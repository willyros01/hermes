/*
 * FIDUNIO voice calls — the shared owner (same code on iPhone, iPad, Android and web). CALLS-PLAN.md.
 * Serialized: one step at a time, never fire-and-forget; every call state comes from the database or the
 * native call part, never a guess.
 *  - syncDevice(): at every unlock — gives the native call part what it needs to answer with the app closed,
 *    registers this device for ringing, publishes its call key vouched for each chat partner.
 *  - startCall(): caller (unlocked) — relay pass, offer from the calling engine, encrypted for each of the
 *    other person's vouched devices, call + offers saved in ONE commit, then waits for the encrypted answer.
 * Incoming calls are answered by the native call part (works on a locked phone); this owner only shows them.
 */
import {sealOffer,openAnswer,endorse,checkEndorsement,validJwk} from "./call-crypto.js";

export const CALL_TEXT=Object.freeze({
  web:"Calls work in the FIDUNIO app.",
  noMic:"FIDUNIO needs the microphone for calls. Allow it in Settings.",
  oldVersion:name=>`${name} needs to update FIDUNIO to take calls.`,
  notReady:name=>`${name} needs to open FIDUNIO once to take calls.`,
  busy:name=>`${name} is on another call.`,
  blocked:"This call can't be made.",
  failed:"The call could not start. Check the connection and try again.",
  inCall:"You are already on a call.",
  off:"Calls are switched off for now."
});

/* A native step that never answers must never block the next call (serialized queue): at most this long. */
const NATIVE_WAIT_MS=20000;
function bounded(p,ms=NATIVE_WAIT_MS){let t;return Promise.race([Promise.resolve(p),new Promise((_,bad)=>{t=setTimeout(()=>bad(new Error("The call part did not answer.")),ms);})]).finally(()=>clearTimeout(t));}
function randomId(){const b=new Uint8Array(16);globalThis.crypto.getRandomValues(b);return Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");}

export function createCallOwner(d){
  for(const fn of ["getUid","getAccountPrivateKey","getInstallationId","getProject","getRefreshToken","getPublicKey","listCallKeys",
    "saveCallDevice","getIceServers","createCall","subscribeCall","subscribeAnswers","endCall","adapter","getAndroidPushToken"])
    if(!(fn in d))throw new Error("Call owner is missing "+fn);
  const a=d.adapter,log=d.log||(()=>{});
  let queue=Promise.resolve();
  const serial=fn=>{const p=queue.then(fn,fn);queue=p.catch(()=>{});return p;};
  let active=null;            // {callId, peerUid, peerName, unsubCall, unsubAnswers, done}
  let voipToken="";
  let lastSync="";

  /* ---- device registration (at every unlock) ---- */
  function syncDevice({peers=[]}={}){
    return serial(async()=>{
      if(!a.callsAvailable())return{ok:false,reason:"web"};
      const uid=d.getUid(),priv=d.getAccountPrivateKey(),installationId=d.getInstallationId();
      if(!uid||!priv||!installationId)return{ok:false,reason:"locked"};
      const {projectId,apiKey,emulatorHost=""}=d.getProject();
      const refreshToken=await d.getRefreshToken();
      const conf=await bounded(a.configureCalls({projectId,apiKey,uid,installationId,refreshToken,emulatorHost}));
      const callPub=conf?.callKey;
      if(!validJwk(callPub))throw new Error("This device has no call key.");
      const platform=a.callPlatform()==="ios"?"ios-native":"android-native";
      let pushToken="";
      if(platform==="ios-native"){voipToken=conf.voipToken||voipToken||(await a.callStatus())?.voipToken||"";pushToken=voipToken;}
      else pushToken=await d.getAndroidPushToken();
      /* Simulator tests (local "demo-" database only): simulators get no Apple/Google call wake-up address. */
      if(!pushToken&&emulatorHost&&String(projectId).startsWith("demo-"))pushToken=platform==="ios-native"?"0".repeat(64):"simulator-test-token-".padEnd(40,"0");
      if(!pushToken)return{ok:false,reason:"no-push-token"};
      const endorsements={};
      for(const p of peers){
        if(!p?.uid||p.uid===uid)continue;
        try{const pk=await d.getPublicKey(p.uid);if(!validJwk(pk?.publicJwk))continue;
          endorsements[p.uid]=await endorse({accountPrivateKey:priv,partnerAccountJwk:pk.publicJwk,ownerUid:uid,partnerUid:p.uid,installationId,deviceJwk:callPub});}
        catch(e){log("call endorse skipped",p.uid,e?.message);}
      }
      const sig=JSON.stringify([pushToken,callPub.x,Object.keys(endorsements).sort()]);
      if(sig===lastSync)return{ok:true,unchanged:true};
      await d.saveCallDevice({installationId,platform,voipToken:platform==="ios-native"?pushToken:"",fcmToken:platform==="android-native"?pushToken:"",callPub,endorse:endorsements});
      lastSync=sig;
      return{ok:true,endorsed:Object.keys(endorsements).length};
    });
  }
  function noteVoipToken(t){voipToken=String(t||"");lastSync="";}

  /* ---- outgoing ---- */
  function startCall({conversationId,peerUid,peerName}){
    return serial(async()=>{
      if(!a.callsAvailable())return{ok:false,message:CALL_TEXT.web};
      if(active)return{ok:false,message:CALL_TEXT.inCall};
      const uid=d.getUid(),priv=d.getAccountPrivateKey();
      if(!uid||!priv)return{ok:false,message:CALL_TEXT.failed};
      const mic=await bounded(a.requestMicrophone(),60000).catch(()=>({granted:false}));
      if(!mic?.granted)return{ok:false,message:CALL_TEXT.noMic};
      /* The other person's devices that vouch for me. */
      const peerKey=await d.getPublicKey(peerUid);
      const keys=await d.listCallKeys(peerUid);
      if(!keys.length)return{ok:false,message:CALL_TEXT.oldVersion(peerName)};
      const devices=[];
      for(const k of keys){
        if(!validJwk(k.callPub)||!validJwk(peerKey?.publicJwk))continue;
        const ok=await checkEndorsement({accountPrivateKey:priv,ownerAccountJwk:peerKey.publicJwk,ownerUid:peerUid,myUid:uid,installationId:k.installationId||k.id,deviceJwk:k.callPub,tag:k.endorse?.[uid]});
        if(ok)devices.push({deviceId:k.installationId||k.id,jwk:k.callPub});
      }
      if(!devices.length)return{ok:false,message:CALL_TEXT.notReady(peerName)};
      const callId=randomId();
      let relay={iceServers:[]};
      try{relay=await d.getIceServers("")||relay;}catch(e){log("relay pass failed",e?.message);}
      let sdp;
      try{sdp=(await bounded(a.startOutgoingCall({callId,peerName,conversationId,iceServers:relay.iceServers||[]})))?.sdp;}
      catch(e){return{ok:false,message:/progress/i.test(String(e?.message))?CALL_TEXT.inCall:CALL_TEXT.failed};}
      if(!sdp){await a.hangUpCall(callId).catch(()=>{});return{ok:false,message:CALL_TEXT.failed};}
      const offers=[];
      for(const dev of devices)offers.push({deviceId:dev.deviceId,env:await sealOffer({accountPrivateKey:priv,deviceJwk:dev.jwk,callId,deviceId:dev.deviceId,sdp})});
      try{await d.createCall({callId,conversationId,peerUid,offers});}
      catch(e){await a.hangUpCall(callId).catch(()=>{});const off=/permission/i.test(String(e?.code||e?.message));return{ok:false,message:off?CALL_TEXT.blocked:CALL_TEXT.failed};}
      active={callId,peerUid,peerName,devices,answered:false};
      active.unsubCall=d.subscribeCall(callId,doc=>onCallDoc(callId,doc),()=>{});
      active.unsubAnswers=d.subscribeAnswers(callId,rows=>onAnswers(callId,rows),()=>{});
      return{ok:true,callId};
    });
  }

  function clearActive(callId){
    if(!active||active.callId!==callId)return;
    try{active.unsubCall?.();}catch{}
    try{active.unsubAnswers?.();}catch{}
    active=null;
  }

  function onCallDoc(callId,doc){
    if(!active||active.callId!==callId||!doc)return;
    if(doc.state==="ended"){
      const why=doc.endReason||"hangup";
      clearActive(callId);
      void a.hangUpCall(callId).catch(()=>{});
      d.onEnded?.({callId,reason:why});
    }
  }

  function onAnswers(callId,rows){
    void serial(async()=>{
      if(!active||active.callId!==callId||active.answered)return;
      const row=rows.find(r=>r.kind==="answer"&&r.env&&r.fromUid===active.peerUid);
      if(!row)return;
      const deviceId=String(row.env.device||String(row.id).replace(/^answer-/,""));
      const dev=active.devices.find(x=>x.deviceId===deviceId);
      if(!dev)return;
      try{
        const sdp=await openAnswer({accountPrivateKey:d.getAccountPrivateKey(),deviceJwk:dev.jwk,callId,deviceId,env:row.env});
        active.answered=true;
        await bounded(a.takeCallAnswer({callId,sdp}));
      }catch(e){log("answer could not be used",e?.message);await hangUp(callId,"failed");}
    });
  }

  function hangUp(callId=active?.callId,reason="hangup"){
    if(!callId)return Promise.resolve(false);
    return Promise.resolve().then(async()=>{
      await a.hangUpCall(callId).catch(()=>{});
      return true;
    });
  }

  /* The native call part ended the call (for any reason): this owner forgets it, so a new call can start. */
  function nativeEnded(callId){if(active&&active.callId===callId){clearActive(callId);}}
  function current(){return active?{callId:active.callId,peerName:active.peerName,peerUid:active.peerUid}:null;}

  return Object.freeze({syncDevice,noteVoipToken,startCall,hangUp,current,nativeEnded,_onCallDoc:onCallDoc,_onAnswers:onAnswers});
}

/* "Missed call", "Call, 5 min" — the chat's call lines (plain words). */
export function callLine(call,myUid){
  const mine=call?.callerUid===myUid;
  const toMs=t=>typeof t?.toMillis==="function"?t.toMillis():(typeof t==="number"?t:0);
  const start=toMs(call?.answeredAt),end=toMs(call?.endedAt);
  if(start&&end&&end>start){const min=Math.max(1,Math.round((end-start)/60000));return `${mine?"Outgoing call":"Call"}, ${min} min`;}
  if(call?.state==="ringing"||call?.state==="active")return mine?"Calling…":"Incoming call";
  if(mine)return call?.endReason==="declined"?"Call declined":call?.endReason==="busy"?"Busy":"No answer";
  return "Missed call";
}
