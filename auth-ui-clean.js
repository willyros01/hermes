/*
 * FIDUNIO authentication gate only.
 * Settings/Profile/Administration/Invitations are deliberately NOT owned here.
 * See CODING-GUIDELINES.md and settings-lifecycle.js.
 */
import {
  isFirebaseConfigured,
  initFirebase,
  getFirebaseUser,
  getFidunioAccessInfo,
  listCloudUsers,
  getCloudUserDevices,
  signInFidunio,
  signOutFidunio,
  sendFidunioPasswordReset
} from "./firebase.js";
import {validateFidunioInvitation,redeemInvitationForEnrollment} from "./invitation-owner.js";
import {markSuccessfulAuthBypass,getLocalSecurityStatus,verifyLocalPin,verifyBiometric,setLocalPin,saveLocalAccountE2EEIdentity,readLocalAccountE2EEIdentity,inspectLocalAccountE2EEIdentity,markPasswordResetPending,hasPasswordResetPending,clearPasswordResetPending} from "./local-security.js";
import {bindAuthenticatedAccountE2EE,unlockAccountE2EE,enrollAccountE2EE,recoverAccountE2EE,restoreLocalAccountE2EE,getAccountE2EERuntimeIdentity,resetAccountE2EEForSignOut} from "./e2ee-account-runtime.js";
import {mountSixDigitPinInput} from "./pin-input.js";
import {acceptLegalPolicy} from "./legal-acceptance-client.js";
import {
  getAccountStorageStatus,
  inspectLegacyAccountIdentity,
  inspectQuarantinedAccountIdentity,
  recoverQuarantinedE2EEIdentity,
  activateAccountStorage
} from "./account-storage.js";
import {readInitialNativeInvitationToken,subscribeNativeInvitationLinks} from "./invitation-platform-adapter.js";

const VERSION=globalThis.FIDUNIO_RELEASE?.version||"";
let appStarted=false;
let appStartPromise=null;
let pendingNativeInviteToken="";
let invitationLinkSubscriptionStarted=false;

function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function inviteTokenFromUrl(){return pendingNativeInviteToken||new URL(location.href).searchParams.get("invite")||"";}
function clearInviteFromUrl(){pendingNativeInviteToken="";const u=new URL(location.href);if(!u.searchParams.has("invite"))return;u.searchParams.delete("invite");history.replaceState(null,"",u.pathname+(u.search||"")+u.hash);}
async function initializeInvitationLinkRouting(){
  if(invitationLinkSubscriptionStarted)return;
  invitationLinkSubscriptionStarted=true;
  pendingNativeInviteToken=await readInitialNativeInvitationToken();
  subscribeNativeInvitationLinks(token=>{
    pendingNativeInviteToken=token;
    if(!getFirebaseUser()&&!appStarted)renderGate("join");
  });
}
function authShell(inner){document.querySelector("#app").innerHTML=`<main class="app-shell unlock"><section class="unlock-card" style="max-width:520px"><div class="unlock-brand"><img class="brand-logo" src="fidunio-logo.png" alt="Fidunio logo"></div><h1>FIDUNIO</h1><p>Private Messaging</p>${inner}<div class="small-note">FIDUNIO ${esc(VERSION)} • Invite-only access</div></section></main>`;}

async function sendPasswordReset(email){return sendFidunioPasswordReset(email);}
function canonicalJwk(jwk){return JSON.stringify({kty:jwk?.kty||"",crv:jwk?.crv||"",x:jwk?.x||"",y:jwk?.y||""});}
async function resolveIdentityOwnerUid(identity){
  if(!identity?.publicJwk&&!identity?.deviceId)return null;
  const current=await getFidunioAccessInfo();
  const others=await listCloudUsers();
  const profiles=[current.profile,...others].filter(Boolean);
  const wantedKey=identity.publicJwk?canonicalJwk(identity.publicJwk):null;
  const wantedDevice=String(identity.deviceId||"");
  const matches=new Set();
  for(const profile of profiles){
    if(wantedKey&&canonicalJwk(profile.e2eePublicJwk)===wantedKey)matches.add(profile.uid);
    try{
      const devices=await getCloudUserDevices(profile.uid);
      if(devices.some(d=>
        (wantedDevice&&String(d.deviceId||d.id||"")===wantedDevice)||
        (wantedKey&&canonicalJwk(d.publicJwk)===wantedKey)
      ))matches.add(profile.uid);
    }catch(err){console.warn("Could not inspect device registry for legacy identity ownership",profile.uid,err);}
  }
  return matches.size===1?[...matches][0]:null;
}
async function resolveLegacyOwnerUid(){
  const legacy=await inspectLegacyAccountIdentity();
  if(!legacy.hasLegacyData||(!legacy.publicJwk&&!legacy.deviceId))return null;
  return resolveIdentityOwnerUid(legacy);
}
async function recoverVerifiedQuarantinedIdentity(userUid){
  const legacy=await inspectQuarantinedAccountIdentity();
  if(!legacy.hasIdentity)return{recovered:false,reason:"no-quarantined-identity"};
  const ownerUid=await resolveIdentityOwnerUid(legacy);
  if(ownerUid!==userUid)return{recovered:false,reason:ownerUid?"belongs-to-other-account":"ownership-ambiguous"};
  return recoverQuarantinedE2EEIdentity(userUid,{legacyOwnerUid:ownerUid});
}

async function startAppAfterLegalAcceptance(user){
  // First-launch acceptance is device-owned and already completed before Auth.
  // Keep the server record as best-effort audit only; it must never block login.
  acceptLegalPolicy().catch(err=>console.warn("Legal acceptance server sync deferred",err));
  return startApp();
}

async function startApp(){
  if(appStarted)return;
  if(appStartPromise)return appStartPromise;
  appStartPromise=(async()=>{
    const user=getFirebaseUser();
    if(!user)throw new Error("Authenticated account is required before FIDUNIO can start.");
    const storageStatus=await getAccountStorageStatus();
    let legacyOwnerUid=null;
    if(!storageStatus.activeUid){
      try{legacyOwnerUid=await resolveLegacyOwnerUid();}
      catch(err){console.warn("FIDUNIO could not uniquely identify legacy local-data ownership; legacy data will be quarantined",err);}
    }
    await activateAccountStorage(user.uid,{legacyOwnerUid});
    // Stable-identity invariant: ordinary startup never overwrites the active E2EE identity from quarantine.
    // Do not mark startup complete until the complete application module graph has loaded.
    const appModule=await import("./app.js");
    await appModule.FIDUNIO_APP_READY;
    clearInviteFromUrl();
    appStarted=true;
  })();
  try{await appStartPromise;}
  catch(error){appStartPromise=null;throw error;}
}

/* 1.1.92 (iPad simulator, 25 Dec): right after a restart the database can say "the client is offline" for a few
 * seconds while the connection comes up, and FIDUNIO showed a failure screen with the database's own words. A
 * passing connection problem is now retried by itself (4 tries over about 30 s, "Connecting…" on screen); only then
 * the screen appears, in plain words. */
function isPassingConnectionProblem(error){
  const text=String(error?.code||"")+" "+String(error?.message||error||"");
  return /unavailable|client is offline|offline|network|timed? ?out|did not respond|deadline|failed to fetch|load failed/i.test(text);
}
function renderAuthenticatedTransitionFailure(user,error,retry,attempt=0){
  console.warn("FIDUNIO opening failed",error);
  if(isPassingConnectionProblem(error)&&attempt<4){
    const wait=[2000,4000,8000,15000][attempt];
    authShell(`<p class="small-note"><strong>Signed in successfully.</strong></p><p class="small-note">Connecting to FIDUNIO… (try ${attempt+1} of 4)</p>`);
    setTimeout(async()=>{try{await retry();}catch(nextError){renderAuthenticatedTransitionFailure(user,nextError,retry,attempt+1);}},wait);
    return;
  }
  const message=isPassingConnectionProblem(error)?"FIDUNIO's server can't be reached right now. Check the connection, then tap Retry.":(/firebase|firestore|permission|insufficient/i.test(String(error?.message||error))?"FIDUNIO could not open your messages. Tap Retry.":(error?.message||String(error)));
  authShell(`<p class="small-note"><strong>Signed in successfully.</strong></p><p class="small-note">FIDUNIO could not finish opening secure messaging. Your email/password was accepted; this is not being reported as a credential failure.</p><p class="warning-note">${esc(message)}</p><button class="primary" id="authTransitionRetryBtn">Retry Opening FIDUNIO</button><button class="secondary" id="authTransitionSignOutBtn" style="margin-top:10px">Use Another Account</button>`);
  document.querySelector("#authTransitionRetryBtn").onclick=async()=>{
    const btn=document.querySelector("#authTransitionRetryBtn");btn.disabled=true;btn.textContent="Retrying…";
    try{await retry();}
    catch(nextError){renderAuthenticatedTransitionFailure(user,nextError,retry);}
  };
  document.querySelector("#authTransitionSignOutBtn").onclick=async()=>{resetAccountE2EEForSignOut();await signOutFidunio();renderGate("signin");};
}

async function openStartedAppOrOfferRetry(user){
  try{await startAppAfterLegalAcceptance(user);}
  catch(error){renderAuthenticatedTransitionFailure(user,error,()=>startAppAfterLegalAcceptance(user));}
}

async function unlockAccountForMessaging(user,password,pin,{hasIdentity}={}){
  if(!/^\d{6}$/.test(pin))throw new Error("Enter your six-digit FIDUNIO PIN.");
  if(hasIdentity){
    try{await unlockAccountE2EE({uid:user.uid,password,pin});}
    catch(unlockError){
      try{await recoverAccountE2EE({uid:user.uid,newPassword:password,pin});}
      catch(recoveryError){if(recoveryError&&typeof recoveryError==="object"&&!recoveryError.cause)recoveryError.cause=unlockError;throw recoveryError;}
    }
  }
  else await enrollAccountE2EE({uid:user.uid,password,pin});
  const identity=getAccountE2EERuntimeIdentity();
  const local=getLocalSecurityStatus();
  if(local.hasPin&&!await verifyLocalPin(pin))throw new Error("This device uses a different FIDUNIO PIN.");
  if(!local.hasPin)await setLocalPin(pin);
  await saveLocalAccountE2EEIdentity(identity);
  markSuccessfulAuthBypass();
}

/* Lock PIN record missing on this device (2026-11-25, owner design): the lock PIN and the
 * encryption PIN are the same PIN. The typed PIN is checked together with the password
 * against the encryption key ONLY (no recovery, no re-wrap); only then is the same PIN saved
 * back as this device's lock PIN. A wrong password or PIN leaves everything as it was. */
async function restoreMissingLocalPin(user,password,pin){
  if(!/^\d{6}$/.test(pin))throw new Error("Enter your six-digit FIDUNIO PIN.");
  if(!password)throw new Error("Enter your password.");
  try{await unlockAccountE2EE({uid:user.uid,password,pin});}
  catch(error){throw new Error("Could not unlock with this password and PIN. Nothing was changed.");}
  if(!getLocalSecurityStatus().hasPin)await setLocalPin(pin);
  if(!await verifyLocalPin(pin))throw new Error("This device uses a different FIDUNIO PIN.");
  await saveLocalAccountE2EEIdentity(getAccountE2EERuntimeIdentity());
  markSuccessfulAuthBypass();
}

async function renderSessionUnlock(user,{hasIdentity,identity,password=""}={}){
  const saved=identity?await readLocalAccountE2EEIdentity(user.uid,identity):null;
  const security=getLocalSecurityStatus();
  /* The device holds its key copy but its lock PIN record is gone: password + PIN, never PIN-only. */
  const restorePin=!!saved&&!security.hasPin;

  const signOut=async()=>{resetAccountE2EEForSignOut();await signOutFidunio();renderGate("signin");};

  if(saved&&!restorePin){
    let showPinFallback=!security.hasBiometric;
    const paint=(message="")=>{
      authShell(`<p class="small-note">Welcome back, ${esc(user.email||"FIDUNIO user")}.</p>${security.hasBiometric?'<button class="primary" id="sessionDeviceBtn">Unlock with Face ID or Biometric</button>':""}${security.hasBiometric&&!showPinFallback?'<button class="secondary" id="sessionShowPinBtn" style="margin-top:10px">Use PIN instead</button>':""}${showPinFallback?'<label class="form-label" id="sessionPinLabel">FIDUNIO PIN</label><div id="sessionPinHost"></div><button class="primary" id="sessionUnlockBtn" style="margin-top:14px">Unlock with PIN</button>':""}<button class="secondary" id="sessionSignOutBtn" style="margin-top:10px">Use Another Account</button><div id="sessionNote">${message?`<p class="warning-note" role="alert">${esc(message)}</p>`:""}</div>`);

      document.querySelector("#sessionSignOutBtn").onclick=signOut;
      const reveal=document.querySelector("#sessionShowPinBtn");
      if(reveal)reveal.onclick=()=>{showPinFallback=true;paint();};

      const deviceBtn=document.querySelector("#sessionDeviceBtn");
      if(deviceBtn)deviceBtn.onclick=async()=>{
        deviceBtn.disabled=true;deviceBtn.textContent="Waiting for Face ID or biometric…";
        try{
          if(await verifyBiometric()){restoreLocalAccountE2EE(saved);markSuccessfulAuthBypass();await openStartedAppOrOfferRetry(user);return;}
        }catch{}
        showPinFallback=true;
        paint("Face ID or biometric unlock was cancelled or unavailable. Use your PIN instead.");
      };

      const pinHost=document.querySelector("#sessionPinHost"),unlockBtn=document.querySelector("#sessionUnlockBtn");
      if(pinHost&&unlockBtn){
        const pinInput=mountSixDigitPinInput(pinHost,{onComplete:()=>unlockBtn.click()});
        unlockBtn.onclick=async()=>{
          const pin=pinInput.value();
          if(!/^\d{6}$/.test(pin)){paint("Enter your six-digit FIDUNIO PIN.");return;}
          unlockBtn.disabled=true;unlockBtn.textContent="Unlocking…";pinInput.setDisabled(true);
          try{
            if(!await verifyLocalPin(pin))throw new Error("Incorrect PIN.");
            restoreLocalAccountE2EE(saved);markSuccessfulAuthBypass();
          }catch(err){paint(err?.message||String(err));return;}
          await openStartedAppOrOfferRetry(user);
        };
        setTimeout(()=>pinInput.focus(),0);
      }
    };
    paint();
    return;
  }

  const passwordField=password?"":'<label class="form-label" for="sessionPassword">Password</label><input class="text-input" id="sessionPassword" type="password" autocomplete="current-password" placeholder="Password">';
  authShell(`<p class="small-note">${restorePin?"This device's PIN record is missing. Enter your password and PIN to unlock.":hasIdentity?"Resynchronize secure messaging for":"Set up secure messaging for"} ${restorePin?"":esc(user.email||"this device")}${restorePin?"":"."}</p>${passwordField}<label class="form-label" id="sessionPinLabel">${hasIdentity?"Enter your existing":"Choose your"} six-digit PIN</label><div id="sessionPinHost"></div><button class="primary" id="sessionUnlockBtn" style="margin-top:14px">${restorePin?"Unlock":hasIdentity?"Restore Messaging":"Continue"}</button><button class="secondary" id="sessionSignOutBtn" style="margin-top:10px">Use Another Account</button><div id="sessionNote"></div>`);
  const pinInput=mountSixDigitPinInput(document.querySelector("#sessionPinHost"),{onComplete:()=>document.querySelector("#sessionUnlockBtn")?.click()});
  document.querySelector("#sessionUnlockBtn").onclick=async()=>{
    const btn=document.querySelector("#sessionUnlockBtn"),note=document.querySelector("#sessionNote"),pin=pinInput.value();
    if(!/^\d{6}$/.test(pin)){note.innerHTML='<p class="warning-note" role="alert">Enter your six-digit FIDUNIO PIN.</p>';pinInput.clear();pinInput.focus();return;}
    btn.disabled=true;btn.textContent="Unlocking…";pinInput.setDisabled(true);
    try{
      const typedPassword=password||document.querySelector("#sessionPassword")?.value||"";
      if(restorePin)await restoreMissingLocalPin(user,typedPassword,pin);
      else await unlockAccountForMessaging(user,typedPassword,pin,{hasIdentity});
    }catch(err){
      note.innerHTML=`<p class="warning-note" role="alert">${esc(err?.message||String(err))}</p>`;
      btn.disabled=false;btn.textContent="Unlock Messaging";pinInput.setDisabled(false);pinInput.clear();pinInput.focus();return;
    }
    await openStartedAppOrOfferRetry(user);
  };
  document.querySelector("#sessionSignOutBtn").onclick=signOut;
  setTimeout(()=>password?pinInput.focus():document.querySelector("#sessionPassword")?.focus(),0);
}

async function renderPasswordResetRecovery(user,password,{reason="password-reset"}={}){
  authShell(`<p class="small-note"><strong>Recover Secure Messaging</strong></p><p class="small-note">${reason==="missing-local"?"This account's secure identity is not saved on this installation.":"Your Firebase password was reset. Restore the same messaging identity before FIDUNIO opens."}</p><label class="form-label" id="recoveryPinLabel">Existing six-digit FIDUNIO PIN</label><div id="recoveryPinHost"></div><button class="primary" id="recoverMessagingBtn" style="margin-top:14px">Recover Messaging</button><button class="secondary" id="recoverySignOutBtn" style="margin-top:10px">Use Another Account</button><div id="recoveryNote"></div>`);
  const pinInput=mountSixDigitPinInput(document.querySelector("#recoveryPinHost"),{onComplete:()=>document.querySelector("#recoverMessagingBtn")?.click()});
  document.querySelector("#recoverMessagingBtn").onclick=async()=>{
    const btn=document.querySelector("#recoverMessagingBtn"),note=document.querySelector("#recoveryNote"),pin=pinInput.value(),security=getLocalSecurityStatus();
    btn.disabled=true;btn.textContent="Recovering…";pinInput.setDisabled(true);
    try{
      if(security.hasPin&&!await verifyLocalPin(pin))throw new Error("Incorrect PIN.");
      await recoverAccountE2EE({uid:user.uid,newPassword:password,pin});
      if(!security.hasPin)await setLocalPin(pin);
      await clearPasswordResetPending();markSuccessfulAuthBypass();
    }catch(err){note.innerHTML=`<p class="warning-note">${esc(err?.message||String(err))}</p>`;btn.disabled=false;btn.textContent="Recover Messaging";pinInput.setDisabled(false);pinInput.clear();pinInput.focus();return;}
    await openStartedAppOrOfferRetry(user);
  };
  document.querySelector("#recoverySignOutBtn").onclick=async()=>{resetAccountE2EEForSignOut();await signOutFidunio();renderGate("signin");};
  setTimeout(()=>pinInput.focus(),0);
}

async function enterAfterPasswordSignIn(user,bound,password){
  if(bound.state?.state==="READY"){markSuccessfulAuthBypass();await startAppAfterLegalAcceptance(user);return;}
  if(await hasPasswordResetPending(user.email)){await renderPasswordResetRecovery(user,password);return;}
  const saved=bound.identity?await readLocalAccountE2EEIdentity(user.uid,bound.identity):null;
  if(!saved){
    const local=bound.identity?await inspectLocalAccountE2EEIdentity(user.uid,bound.identity):null;
    if(local?.exists&&local.keyMatches&&!local.revisionMatches){await renderSessionUnlock(user,{hasIdentity:true,identity:bound.identity,password});return;}
    if(bound.hasIdentity){await renderPasswordResetRecovery(user,password,{reason:"missing-local"});return;}
    throw new Error("Secure messaging is not available on this device. Rejoin or recover this installation.");
  }
  /* Password-only sign-in stays as it is (owner, 2026-11-24 22:39). One addition: if this
   * device's lock PIN record is missing, the PIN is asked once so the same PIN is saved back. */
  if(!getLocalSecurityStatus().hasPin){await renderSessionUnlock(user,{hasIdentity:true,identity:bound.identity,password});return;}
  restoreLocalAccountE2EE(saved);
  markSuccessfulAuthBypass();
  await startAppAfterLegalAcceptance(user);
}

function renderGate(mode=inviteTokenFromUrl()?"join":"signin",message=""){
  const loginIcon='<span class="auth-choice-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/></svg></span>';
  const joinIcon='<span class="auth-choice-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M16 11h6"/></svg></span>';
  authShell(`<div class="auth-actions" role="tablist" aria-label="Account access"><button class="auth-choice ${mode==="signin"?"is-selected":""}" id="signInTab" role="tab" aria-selected="${mode==="signin"}" aria-controls="authBody" type="button">${loginIcon}<span>Sign In</span></button><button class="auth-choice ${mode==="join"?"is-selected":""}" id="joinTab" role="tab" aria-selected="${mode==="join"}" aria-controls="authBody" type="button">${joinIcon}<span>Join FIDUNIO</span></button></div><div id="authBody" role="tabpanel" aria-live="polite"></div>${message?`<p class="warning-note">${esc(message)}</p>`:""}`);
  document.querySelector("#signInTab").onclick=()=>renderGate("signin");
  document.querySelector("#joinTab").onclick=()=>renderGate("join");
  if(mode==="join")renderJoin(inviteTokenFromUrl());else renderSignIn();
}

function renderSignIn(){
  const body=document.querySelector("#authBody");
  body.innerHTML=`<label class="form-label" for="loginEmail">Email</label><input class="text-input" id="loginEmail" type="email" autocomplete="username" placeholder="name@example.com"><label class="form-label" for="loginPassword">Password</label><input class="text-input" id="loginPassword" type="password" autocomplete="current-password" placeholder="Password"><button class="primary" id="loginBtn" style="margin-top:14px">Sign In</button><button class="secondary" id="forgotBtn" style="margin-top:10px">Forgot Password</button><div id="loginNote"></div>`;
  document.querySelector("#loginBtn").onclick=async()=>{
    const btn=document.querySelector("#loginBtn");btn.disabled=true;btn.textContent="Signing in…";
    const password=document.querySelector("#loginPassword").value;
    let user;
    try{user=await signInFidunio(document.querySelector("#loginEmail").value.trim(),password);}
    catch(err){resetAccountE2EEForSignOut();try{await signOutFidunio();}catch{}renderGate("signin",err?.message||String(err));return;}
    const continueAfterSignIn=async()=>{
      const bound=await bindAuthenticatedAccountE2EE(user.uid);
      await enterAfterPasswordSignIn(user,bound,password);
    };
    try{await continueAfterSignIn();}
    catch(err){renderAuthenticatedTransitionFailure(user,err,continueAfterSignIn);}
  };
  document.querySelector("#forgotBtn").onclick=async()=>{
    const email=document.querySelector("#loginEmail").value.trim(),note=document.querySelector("#loginNote"),btn=document.querySelector("#forgotBtn");
    if(!email){note.innerHTML='<p class="warning-note">Enter your email address first.</p>';return;}
    btn.disabled=true;
    try{await sendPasswordReset(email);await markPasswordResetPending(email);note.innerHTML='<p class="small-note">Password reset email sent. After choosing the new password, return here to recover secure messaging with your existing FIDUNIO PIN.</p>';}
    catch(err){note.innerHTML=`<p class="warning-note">${esc(err?.message||String(err))}</p>`;}
    finally{btn.disabled=false;}
  };
}

async function renderJoin(initialToken=""){
  const body=document.querySelector("#authBody");
  body.innerHTML=`<label class="form-label" for="inviteCode">Invitation code</label><input class="text-input" id="inviteCode" autocomplete="off" placeholder="Invitation code" value="${esc(initialToken)}"><label class="form-label" for="joinName">Display name</label><input class="text-input" id="joinName" maxlength="80" placeholder="Your display name"><label class="form-label" for="joinEmail">Email</label><input class="text-input" id="joinEmail" type="email" autocomplete="username" placeholder="name@example.com"><label class="form-label" for="joinPassword">Password</label><input class="text-input" id="joinPassword" type="password" autocomplete="new-password" placeholder="At least 6 characters"><label class="form-label" id="joinPinLabel">Choose a six-digit PIN</label><div id="joinPinHost"></div><button class="primary" id="redeemBtn" style="margin-top:14px">Join FIDUNIO</button><div id="joinNote"></div>`;
  const pinInput=mountSixDigitPinInput(document.querySelector("#joinPinHost"),{onComplete:()=>document.querySelector("#redeemBtn")?.focus()});
  document.querySelector("#redeemBtn").onclick=async()=>{
    const btn=document.querySelector("#redeemBtn"),note=document.querySelector("#joinNote"),token=document.querySelector("#inviteCode").value.trim(),name=document.querySelector("#joinName").value.trim(),email=document.querySelector("#joinEmail").value.trim(),password=document.querySelector("#joinPassword").value,pin=pinInput.value();
    if(!/^\d{6}$/.test(pin)){note.innerHTML='<p class="warning-note">Enter a six-digit FIDUNIO PIN.</p>';pinInput.focus();return;}
    btn.disabled=true;pinInput.setDisabled(true);btn.textContent="Creating account…";
    let user;
    try{
      await validateFidunioInvitation(token);
      user=await redeemInvitationForEnrollment(token,email,password,name);
    }catch(err){
      note.innerHTML=`<p class="warning-note">${esc(err?.message||String(err))}</p>`;
      btn.disabled=false;pinInput.setDisabled(false);btn.textContent="Join FIDUNIO";return;
    }
    const finishEnrollment=async()=>{
      const bound=await bindAuthenticatedAccountE2EE(user.uid);
      await unlockAccountForMessaging(user,password,pin,{hasIdentity:bound.hasIdentity});
      await startAppAfterLegalAcceptance(user);
    };
    try{await finishEnrollment();}
    catch(err){renderAuthenticatedTransitionFailure(user,err,finishEnrollment);}
  };
}

export async function runAuthGate(){
  await initializeInvitationLinkRouting();
  if(!isFirebaseConfigured()){authShell('<p class="warning-note">FIDUNIO cannot start because Firebase is not configured.</p>');return;}
  // firebase.js owns the complete Firebase startup lifecycle. App Check is
  // initialized there before Auth/Firestore services are exposed.
  await new Promise(resolve=>{
    let first=true;
    initFirebase(user=>{
      if(first){first=false;resolve(user);return;}
      if(appStarted&&!user)location.reload();
    }).catch(err=>{authShell(`<p class="warning-note">${esc(err?.message||String(err))}</p>`);resolve(null);});
  });
  const user=getFirebaseUser();
  if(user){
    const resumeAuthenticatedSession=async()=>{
      const info=await getFidunioAccessInfo();
      if(!info.profile){renderGate("join","This login is not enrolled in FIDUNIO. Use a valid invitation.");return;}
      const bound=await bindAuthenticatedAccountE2EE(user.uid);
      if(bound.state?.state==="READY")await startAppAfterLegalAcceptance(user);
      else await renderSessionUnlock(user,bound);
    };
    try{await resumeAuthenticatedSession();}
    catch(err){renderAuthenticatedTransitionFailure(user,err,resumeAuthenticatedSession);}
  }else renderGate();
}
