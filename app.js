import {
  isFirebaseConfigured,
  initFirebase,
  ensureFirebaseAuthSession,
  createFidunioAccount,
  signInFidunio,
  signOutFidunio,
  getFirebaseUser,
  startDirectConversation,
  subscribeMyConversations,
  subscribeFidunioBlockedUsers,
  subscribeUserDisplayNames,
  subscribeConversationMessages,
  prioritizeConversationMessage,
  sendCloudMessage,
  markCloudConversationRead,
  getCloudUserProfile,
  getCloudConversation,
  getCloudConversationFromServer,
  publishCloudE2EEPublicKey,
  publishCloudE2EEDevice,
  getCloudUserDevices,
  listCloudUsers,
  createCloudGroup,
  subscribeMyGroups,
  getCloudGroupFromServer,
  readCloudMessageIdsFromServer,
  readCloudGroupMessageIdsFromServer,
  uploadEncryptedAttachment,
  downloadEncryptedAttachment,
  deleteCloudDirectMessageForEveryone,
  deleteCloudGroupMessageForEveryone,
  deleteCloudMyMessagesForEveryone,
  deleteCloudConversationForEveryone,
  setCloudMessageReaction,
  readFidunioFeatures,
  writeMyPresence,
  nudgeCloudConnection,
  getFidunioFirebaseProject,
  getFirebaseRefreshToken,
  getCloudAccountE2EEPublicKey,
  saveCloudCallDevice,
  deleteCloudCallDevice,
  listCloudCallKeys,
  getCloudCallIceServers,
  createCloudCall,
  subscribeCloudCall,
  subscribeCloudCallAnswers,
  endCloudCall,
  subscribeCloudConversationCalls
} from "./firebase.js";
import * as callAdapter from "./call-platform-adapter.js";
import {createCallOwner,callLine,CALL_TEXT} from "./call-owner.js";
import {createCallUi} from "./call-ui.js";
import {getOrCreateNotificationInstallationId} from "./notification-registration.js";
import {encodeEditMessage,parseEditMessage,projectEditedMessages,visibleEditText} from "./message-edit-policy.js";
import {createPresenceOwner,presenceIsOnline} from "./presence-owner.js";
import {
  LOCK_TIMEOUTS,
  getLocalSecurityStatus,
  setLocalPin, verifyLocalPin, changeLocalPin, removeLocalPin,
  enrollBiometric, verifyBiometric, disableBiometric,
  setLockTimeoutMs, consumeSuccessfulAuthBypass, noteLocalUnlock,
  installInactivityMonitor
} from "./local-security.js";
import { mountNewMessageRecipientPicker } from "./new-message-owner.js";
import { mountSettingsLifecycle,startNotificationRegistrationMaintenance,stopNotificationRegistrationMaintenance,removeNotificationRegistrationForSignOut,renewWebNotificationLease,thisDeviceNotificationState,turnOnThisDeviceNotifications } from "./settings-lifecycle.js";
import { openNotificationSettings } from "./help-platform-adapter.js";
import {assertMessageSafety} from "./message-safety-policy.js";
import { bindAuthenticatedAccountE2EE, getAccountE2EELifecycleState, resetAccountE2EEForSignOut, getAccountE2EERuntimeIdentity } from "./e2ee-account-runtime.js";
import { prepareAccountDirectMessage,decryptAccountDirectMessage } from "./e2ee-account-message-runtime.js";
import { mountSixDigitPinInput } from "./pin-input.js";
import {awaitBoundedLocalPinVerification} from "./local-pin-verification-boundary.js";
import { queueGroupTextForApp,flushGroupOutboxForApp,openGroupForApp,refreshGroupReadForApp,prioritizeGroupMessageForApp,closeGroupForApp,resetGroupAppIntegrationForSignOut,renameGroupForApp,addGroupMemberForApp,removeGroupMemberForApp,leaveGroupForApp,grantGroupHistoryForApp } from "./e2ee-account-group-app-integration.js";
import {createGroupMessageStreamLifecycle} from "./group-message-stream-lifecycle.js";
import {MESSAGE_REACTION_CHOICES,summarizeMessageReactions,listMessageReactionAuthors,applyMessageReactionIntent} from "./message-reaction-policy.js";
import {encodeGroupReplyDescriptor,parseGroupReplyDescriptor} from "./group-reply-policy.js";
import {linkifyMessageText,firstWebLink,parseLinkPreviewHtml,linkPreviewMarkup} from "./message-link-policy.js";
import {readLinkPage,linkPagesReadable} from "./link-preview-platform-adapter.js";
import {createHelpOwner,parseHelpCard,renderHelpCardBubble,helpPreview,HELP_GROUP_PREFIX} from "./help-owner.js";

const MESSAGE_DELETE_FOR_EVERYONE_ENABLED=true;
import { planPhysicalLocalMessagePurge } from "./disappearing-local-storage-plan.js";
import { planAuthoritativeMessageProjection } from "./disappearing-authoritative-projection.js";
import { planReconnectOutboxConvergence } from "./disappearing-reconnect-recovery.js";
import { DISAPPEARING_COMPOSE_PRESETS, composeDisappearLabel, stampOutgoingDisappearSelection } from "./disappearing-compose-policy.js";
import {readConversationDisappearSelection,writeConversationDisappearSelection} from "./disappearing-conversation-preference.js";
import { createAttachmentSendService } from "./attachment-send-service.js";
import { createAttachmentReceiveService } from "./attachment-receive-service.js";
import { ATTACHMENT_LIMITS_V1, validateAttachmentSelection } from "./attachment-transport-policy.js";
import { evaluateLargeAttachmentNetworkPolicy, readBrowserAttachmentNetworkState } from "./large-attachment-network-policy.js";
import { awaitBoundedOutboxReconciliation,isOutboxReconciliationTimeout,planTimedOutOutboxRequeue,scheduleAttachmentOutboxRetryIfPending,timeoutRequiresFailedState } from "./outbox-reconciliation-boundary.js";
import {awaitBoundedGroupMemberDirectory,cloudGroupIdsMissingFromAuthoritativeSnapshot} from "./group-membership-lifecycle.js";
import { normalizeNotificationRoute,notificationRouteFromUrl,urlWithoutNotificationRoute,FIDUNIO_NOTIFICATION_ROUTE_MESSAGE,FIDUNIO_HELP_ROUTE_MESSAGE,normalizeHelpRoute } from "./notification-routing.js";
import {listPendingNotificationRoutes,consumePendingNotificationRoutes,groupPendingNotificationRoutes} from "./notification-pending-inbox.js";
import {createOptimisticOutgoingProjectionOwner} from "./optimistic-outgoing-projection.js";
import {createBulkMessageDeleteProjectionOwner} from "./bulk-message-delete-projection.js";
import {createAccountVaultOwner} from "./account-vault-owner.js";
import {reconcileAccountVaultPayload} from "./account-vault-reconciliation.js";
import {activateVerifiedAccountVault} from "./account-vault-activation.js";
import {isNativeIOSRuntime} from "./platform-runtime.js";
import {installBackGesture} from "./back-platform-adapter.js";
import {subscribePlatformBackgroundMessages} from "./background-platform-adapter.js";
/* Features from the database and the "online" mark (owner, 23 Dec) — declared before anything can draw. */
const FEATURES_OFF=Object.freeze({messageEdit:true,presence:false,editWindowMinutes:0,calls:false});
let fidunioFeatures={...FEATURES_OFF};
let peerProfiles={};
let presenceShownKey="";
const presenceOwner=createPresenceOwner({
  write:writeMyPresence,
  isActive:()=>document.visibilityState==="visible"&&!!state.unlocked&&!!firebaseUser,
  onDenied:()=>console.info("FIDUNIO online mark: not switched on in the database yet"),
  log:m=>console.info("FIDUNIO "+m)
});

/* FIDUNIO single-authority local lock integration */
const app = document.querySelector("#app");
const FIDUNIO_VERSION = globalThis.FIDUNIO_RELEASE?.version || "unknown";

const contacts=[]; // legacy group-info compatibility only; no prototype identities

let state = {
  unlocked:false,
  route:"messages",
  previousRoute:"messages",
  online:navigator.onLine,
  selectedId:null,
  toolsOpen:false,
  newGroupMembers:[],
  newGroupName:"",
  modal:null,
  quickPhrases:["Yes","No","OK","On my way","Running late","Call me"],
  conversations:[],
  archivedConversations:{},
  archivedView:false,
  messages:{},
  hiddenMessages:{},
  settings:{previews:false,autoLock:true,textSize:"normal",wifiAttachments:true,appearance:"auto",disappearingTextSeconds:null},
  disappearingByConversation:{},
  peerTrust:{}
};

const DB_NAME = "fidunio-local";
const DB_VERSION = 2;
const STATE_KEY = "app-state";
const VAULT_IMPORT_TRANSITION_KEY="account-vault-import-transition-v1";
let dbPromise = null;
let localKeyPromise = null;
let hydrated = false;
let persistTimer = null;
let localPurgeTail=Promise.resolve();
let bulkMessageDeleteTail=Promise.resolve();
let conversationDeleteTail=Promise.resolve();
let reconnectRecoveryTail=Promise.resolve();
let firebaseReady = false;
let firebaseError = "";
/* 24 Dec (owner): people see plain words, never the database's own error text (that stays in the log). */
function plainSendProblem(err){
  const code=String(err?.code||""),text=String(err?.message||err||"");
  if(code==="fidunio/direct-delivery-denied")return text||"Message could not be delivered to this conversation.";
  if(code==="OUTBOX_RECONCILIATION_TIMEOUT"&&err?.stage==="send-confirmation")return "Not confirmed yet. FIDUNIO checks again when the connection is back.";
  if(/firebase|firestore|permission|insufficient|network|offline|unavailable|deadline|timed? ?out|did not respond|internal|quota/i.test(code+" "+text))return "Not sent yet. FIDUNIO keeps trying.";
  return text;
}
let cloudGroupSubscriptionError = "";
let firebaseUser = null;
let pendingNotificationRoute=notificationRouteFromUrl(globalThis.location?.href||"");
/* A tapped HELP alarm (1.1.87): opened once FIDUNIO is unlocked and signed in. */
let pendingHelpAlertId="";
let notificationRouteRunning=false;
let pendingNotificationInboxMessageIds=[];
let notificationInboxLoadPromise=null;
let appActivationPromise=null;
const appActivationReasons=new Set();
const composerStateByConversation=new Map();
const optimisticOutgoingProjection=createOptimisticOutgoingProjectionOwner();
// Web-only, presentation-only preview. Firestore is still the sole write authority.
const pendingWebReactionPreviews=new Map();
function reactionPreviewKey(conversationId,messageId){return String(conversationId)+":"+String(messageId);}
function reconcileWebReactionPreviews(conversationId,rows){
  for(const row of rows||[]){
    const key=reactionPreviewKey(conversationId,row.id),preview=pendingWebReactionPreviews.get(key);
    if(!preview?.committed)continue;
    const serverValue=String(row.reactions?.[preview.uid]||"");
    if(serverValue===(preview.intent==="apply"?preview.reaction:""))pendingWebReactionPreviews.delete(key);
  }
}
const bulkMessageDeleteProjection=createBulkMessageDeleteProjectionOwner();
let pendingChatViewport=null;
let chatRenderGeneration=0;
let cloudConversationUnsub = null;
let blockedUsersUnsub = null;
let blockedUserIds = new Set();
let cloudConversationSyncPending = false;
let peerDisplayNameUnsub = ()=>{};
let peerDisplayNameKey = "";
let peerDisplayNames = {};
let cloudGroupUnsub = null;
let cloudGroupSyncPending = false;
let addMemberDirectoryRevision = 0;
let groupCandidates = [];
let cloudMessageUnsub = null;
let cloudMessageConversationId = null;
let cloudGroupMessageConversationId = null;
const groupMessageStreamLifecycle=createGroupMessageStreamLifecycle();
let deviceSecurityInfo = null;
let deviceRegistryStatus = "";
let myRegisteredDevices = [];
let localSecurityMessage = "";
let localSecurityMessageIsError = false;
let unlockError = "";
let unlockPinFallbackVisible=false;
let messageSendInFlight=false;
let attachmentPickerActive=false;
let pendingLargeAttachmentSend=null;
const attachmentRuntime=new Map();
const localAttachmentPreviewUrls=new Set();
const attachmentReceiveService=createAttachmentReceiveService({downloadEncryptedAttachment});

function parseAttachmentDescriptor(text){
  if(typeof text!=="string"||!text.trimStart().startsWith("{"))return null;
  try{const descriptor=JSON.parse(text);return descriptor?.fidunioAttachment===1?descriptor:null;}catch{return null;}
}
function messagePreview(text){
  if(parseEditMessage(text))return visibleEditText(text);
  const helpCard=parseHelpCard(text);
  if(helpCard)return helpPreview(helpCard);
  const reply=parseGroupReplyDescriptor(text);
  if(reply)return reply.text;
  const descriptor=parseAttachmentDescriptor(text);
  if(!descriptor)return text||"";
  if(descriptor.kind==="photo"||String(descriptor.type||"").startsWith("image/"))return "📷 Photo";
  if(descriptor.kind==="audio"||String(descriptor.type||"").startsWith("audio/"))return `🔊 ${descriptor.name||"Audio"}`;
  if(descriptor.kind==="video"||String(descriptor.type||"").startsWith("video/"))return `🎬 ${descriptor.name||"Video"}`;
  return `📎 ${descriptor.name||"Attachment"}`;
}
function groupReplyTargetPreview(message){
  const reply=parseGroupReplyDescriptor(message?.text);
  const source=reply?.text??messagePreview(message?.text);
  return String(source||"Message").replace(/\s+/g," ").trim().slice(0,160)||"Message";
}
function beginGroupReply(conversation,message){
  if(!conversation?.cloudGroup||!message)return;
  const key=String(conversation.id),prior=composerStateByConversation.get(key)||{};
  composerStateByConversation.set(key,{...prior,replyTo:{messageId:String(message.id),sender:groupSenderDisplayName(message,conversation)||"FIDUNIO member",isSelf:!!message.mine,preview:groupReplyTargetPreview(message)},focused:true});
  state.modal=null;render();
  setTimeout(()=>document.querySelector(`#messageBox[data-conversation-id="${CSS.escape(key)}"]`)?.focus(),0);
}
function clearGroupReplyComposer(conversationId){
  captureComposerStateFromDom();
  const key=String(conversationId),prior=composerStateByConversation.get(key)||{},next={...prior};
  delete next.replyTo;composerStateByConversation.set(key,next);render();
}
function attachmentRuntimeKey(conversationId,messageId){return `${conversationId}:${messageId}`;}
function releaseAttachmentResult(result){
  if(!result?.url)return;
  if(result.localPreview){if(localAttachmentPreviewUrls.delete(result.url))URL.revokeObjectURL(result.url);}
  else attachmentReceiveService.release(result.url);
}
function loadAttachment(conversationId,message,descriptor,{retry=false}={}){
  const key=attachmentRuntimeKey(conversationId,message.id),existing=attachmentRuntime.get(key);
  if(existing&&!retry)return;
  if(existing?.result?.url)releaseAttachmentResult(existing.result);
  attachmentRuntime.set(key,{status:"loading",descriptor});
  attachmentReceiveService.receive(descriptor).then(result=>{
    attachmentRuntime.set(key,{status:"ready",descriptor,result});
    if(state.route==="chat"&&String(state.selectedId)===String(conversationId))render({background:true});
  }).catch(error=>{
    attachmentRuntime.set(key,{status:"error",descriptor,error});
    if(state.route==="chat"&&String(state.selectedId)===String(conversationId))render({background:true});
  });
}

function setLocalSecurityMessage(message,isError=false){
  localSecurityMessage=String(message||"");
  localSecurityMessageIsError=!!isError;
}
function lockLocalApp(reason="manual"){
  if(!state.unlocked)return;
  state.unlocked=false;
  state.toolsOpen=false;
  state.modal=null;
  unlockError="";
  unlockPinFallbackVisible=false;
  render();
  void presenceOwner.visibilityChanged();
}
/* Android Back swipe/key (2026-11-24). Runs the same control a tap would:
 * close an open pop-up first, then the screen's own Back/Close control.
 * Returns false when there is nothing to go back to (Android then moves
 * FIDUNIO to the background). The lock screen is never bypassed. */
function handleAndroidBack(){
  if(!state.unlocked)return false;
  const visible=el=>!!el&&!el.disabled&&el.offsetParent!==null;
  if(state.modal){
    const host=document.querySelector(".modal-backdrop");
    const cancel=[...(host?.querySelectorAll("#modalCancel,.modal-cancel")||[])].find(visible);
    if(cancel)cancel.click();else if(host)host.click();else{state.modal=null;render();}
    return true;
  }
  if(state.toolsOpen){state.toolsOpen=false;render();return true;}
  const control=["#closeRecoveryResultBtn","#inviteModalCancel","#adminCloseBtn","#backBtn"].map(id=>document.querySelector(id)).find(visible);
  if(control){control.click();return true;}
  return false;
}
function unlockLocalApp(){
  state.unlocked=true;
  unlockError="";
  unlockPinFallbackVisible=false;
  noteLocalUnlock();
  render();
  void requestAppActivation("unlock");
  helpOwner.afterUnlock();
  void presenceOwner.visibilityChanged();
  scheduleCallSync();
}
function setUnlockTransitionStatus(message){
  const button=document.querySelector("#localPinUnlockBtn")||document.querySelector("#deviceUnlockBtn");
  if(button)button.textContent=String(message||"Opening FIDUNIO…");
}

/* iPadOS/iOS can close this storage while FIDUNIO is in the background ("The database connection is
 * closing"; seen on iPad minis, 27 Dec 2026). A closed connection is never used again: it is checked each
 * time it is handed out and, if closed, a fresh one is opened (the save then goes ahead as normal). */
function connectionUsable(db){
  try{db.transaction("meta","readonly");return true;}
  catch(err){return false;}
}
function openDb(){
  if(dbPromise){
    const current=dbPromise;
    return current.then(db=>{
      if(connectionUsable(db))return db;
      if(dbPromise===current)dbPromise=null;
      try{db.close();}catch{}
      console.warn("FIDUNIO local storage was closed by the system; opening it again");
      return openDb();
    },err=>{if(dbPromise===current)dbPromise=null;throw err;});
  }
  dbPromise = new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
      if(!db.objectStoreNames.contains("outbox")) db.createObjectStore("outbox",{keyPath:"id"});
      if(!db.objectStoreNames.contains("history")) db.createObjectStore("history");
    };
    req.onsuccess=()=>{
      const db=req.result,mine=dbPromise;
      db.onclose=()=>{if(dbPromise===mine)dbPromise=null;};
      db.onversionchange=()=>{try{db.close();}catch{}if(dbPromise===mine)dbPromise=null;};
      resolve(db);
    };
    req.onerror=()=>{dbPromise=null;reject(req.error);};
  });
  return dbPromise;
}
/* Simulator check only: closes the storage the way iPadOS does, so the check can prove FIDUNIO recovers. */
globalThis.__fidunioCloseLocalStorageForTest=async()=>{const db=await openDb();db.close();return true;};
function idbRequest(req){
  return new Promise((resolve,reject)=>{
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function getLocalKey(){
  if(localKeyPromise) return localKeyPromise;
  localKeyPromise=(async()=>{
    const db=await openDb();

    // Read in its own transaction. Safari/iOS can auto-close an IndexedDB
    // transaction across an await, so never reuse that transaction after
    // asynchronous key generation.
    let key=await idbRequest(db.transaction("meta","readonly").objectStore("meta").get("local-key"));
    if(key) return key;

    key=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
    const tx=db.transaction("meta","readwrite");
    tx.objectStore("meta").put(key,"local-key");
    await txDone(tx);
    return key;
  })().catch(err=>{
    localKeyPromise=null;
    throw err;
  });
  return localKeyPromise;
}
function bytesToB64(bytes){
  let s=""; bytes.forEach(b=>s+=String.fromCharCode(b)); return btoa(s);
}
function b64ToBytes(s){
  const raw=atob(s); return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
async function encryptLocal(value){
  const key=await getLocalKey();
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=new TextEncoder().encode(JSON.stringify(value));
  const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,data);
  return {iv:bytesToB64(iv),ciphertext:bytesToB64(new Uint8Array(cipher))};
}
async function decryptLocal(record){
  const key=await getLocalKey();
  const plain=await crypto.subtle.decrypt(
    {name:"AES-GCM",iv:b64ToBytes(record.iv)},key,b64ToBytes(record.ciphertext)
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
function serializableState(){
  return {
    conversations:state.conversations,
    archivedConversations:state.archivedConversations,
    messages:Object.fromEntries(Object.entries(state.messages).map(([conversationId,messages])=>[conversationId,(Array.isArray(messages)?messages:[]).filter(message=>!message?.ephemeralAttachmentWait)])),
    hiddenMessages:state.hiddenMessages,
    settings:state.settings,
    disappearingByConversation:state.disappearingByConversation,
    peerTrust:state.peerTrust,
    quickPhrases:state.quickPhrases,
    selectedId:state.selectedId
  };
}
function txDone(tx){
  return new Promise((resolve,reject)=>{
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>reject(tx.error || new Error("IndexedDB transaction failed"));
    tx.onabort=()=>reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}
async function persistState(){
  if(!hydrated) return;
  try{
    const db=await openDb();
    const encrypted=await encryptLocal(serializableState());
    const tx=db.transaction("meta","readwrite");
    tx.objectStore("meta").put(encrypted,STATE_KEY);
    await txDone(tx);
  }catch(err){ console.warn("Local state persistence failed",err); }
}
function persistSoon(){
  if(!hydrated) return;
  clearTimeout(persistTimer);
  persistTimer=setTimeout(()=>{ persistState(); },80);
}
async function loadPersistedState(){
  try{
    const db=await openDb();
    const encrypted=await idbRequest(db.transaction("meta","readonly").objectStore("meta").get(STATE_KEY));
    if(!encrypted) return;
    const saved=await decryptLocal(encrypted);
    if(saved.conversations) state.conversations=saved.conversations;
    if(saved.archivedConversations&&typeof saved.archivedConversations==="object")state.archivedConversations=saved.archivedConversations;
    if(saved.messages) state.messages=saved.messages;
    if(saved.hiddenMessages&&typeof saved.hiddenMessages==="object")state.hiddenMessages=saved.hiddenMessages;
    if(saved.disappearingByConversation&&typeof saved.disappearingByConversation==="object"&&!Array.isArray(saved.disappearingByConversation))state.disappearingByConversation=saved.disappearingByConversation;
    if(saved.settings) state.settings={...state.settings,...saved.settings};
    if(saved.peerTrust && typeof saved.peerTrust==="object") state.peerTrust=saved.peerTrust;
    if(saved.quickPhrases) state.quickPhrases=saved.quickPhrases;
    if(saved.selectedId && state.conversations.some(c=>String(c.id)===String(saved.selectedId))) state.selectedId=saved.selectedId;
  }catch(err){ console.warn("Could not restore local Fidunio state",err); }
}
async function readEncryptedAccountSnapshot(){
  const db=await openDb(),tx=db.transaction(["meta","history","outbox"],"readonly"),meta=tx.objectStore("meta"),history=tx.objectStore("history"),outbox=tx.objectStore("outbox");
  const [appState,historyKeys,historyValues,outboxRows]=await Promise.all([idbRequest(meta.get(STATE_KEY)),idbRequest(history.getAllKeys()),idbRequest(history.getAll()),idbRequest(outbox.getAll())]);
  await txDone(tx);return{appState,history:historyKeys.map((key,index)=>({key,value:historyValues[index]})),outbox:outboxRows};
}
async function writeEncryptedAccountSnapshot(snapshot,{transition=null}={}){
  const db=await openDb(),tx=db.transaction(["meta","history","outbox"],"readwrite"),meta=tx.objectStore("meta"),history=tx.objectStore("history"),outbox=tx.objectStore("outbox");
  if(snapshot?.appState===undefined)meta.delete(STATE_KEY);else meta.put(snapshot.appState,STATE_KEY);history.clear();outbox.clear();
  for(const row of snapshot?.history||[])history.put(row.value,row.key);for(const row of snapshot?.outbox||[])outbox.put(row);
  if(transition===null)meta.delete(VAULT_IMPORT_TRANSITION_KEY);else meta.put(transition,VAULT_IMPORT_TRANSITION_KEY);await txDone(tx);
}
async function recoverInterruptedVaultImport(){
  const db=await openDb(),transition=await idbRequest(db.transaction("meta","readonly").objectStore("meta").get(VAULT_IMPORT_TRANSITION_KEY));
  if(!transition)return false;if(!transition.before||transition.schemaVersion!==1)throw new Error("An interrupted FIDUNIO Vault restoration requires a safe local reset.");
  await writeEncryptedAccountSnapshot(transition.before);return true;
}
async function capturePortableAccountVaultPayload(identity){
  if(!firebaseUser||String(firebaseUser.uid)!==String(identity.uid))throw new Error("The authenticated account changed before FIDUNIO Vault creation.");
  clearTimeout(persistTimer);persistTimer=null;await localPurgeTail.catch(()=>{});await outboxCycleTail.catch(()=>{});await persistState();
  const raw=await readEncryptedAccountSnapshot(),appState=raw.appState?await decryptLocal(raw.appState):serializableState(),history=[],outbox=[];
  for(const row of raw.history){const value=await decryptLocal(row.value);history.push({...value,conversationId:String(value?.conversationId||row.key)});}
  for(const row of raw.outbox){outbox.push({id:String(row.id),conversationId:String(row.conversationId||""),createdAt:Number(row.createdAt)||Date.now(),sendAttempted:row.sendAttempted===true,payload:await decryptLocal(row.payload)});}
  if(!state.online)throw new Error("Connect to the internet before creating a FIDUNIO Recovery File.");
  return reconcileAccountVaultPayload({payload:{schemaVersion:1,uid:String(identity.uid),keyId:String(identity.keyId),identityRevision:Number(identity.revision),capturedAt:Date.now(),appState,history,outbox},readDirectIds:id=>readCloudMessageIdsFromServer(id,String(identity.uid)),readGroupIds:readCloudGroupMessageIdsFromServer});
}
async function activatePortableAccountVaultPayload(payload){
  if(!state.online||!firebaseUser)throw new Error("Connect to the internet and sign in before restoring a FIDUNIO Vault.");
  const uid=String(firebaseUser.uid),candidate=await reconcileAccountVaultPayload({payload,readDirectIds:id=>readCloudMessageIdsFromServer(id,uid),readGroupIds:readCloudGroupMessageIdsFromServer});
  const encryptedState=await encryptLocal(candidate.appState),encryptedHistory=[],encryptedOutbox=[];
  for(const record of candidate.history){encryptedHistory.push({key:String(record.conversationId),value:await encryptLocal(record)});}
  for(const record of candidate.outbox){encryptedOutbox.push({id:String(record.id),conversationId:String(record.conversationId),createdAt:Number(record.createdAt)||Date.now(),sendAttempted:record.sendAttempted===true,payload:await encryptLocal(record.payload)});}
  const next={appState:encryptedState,history:encryptedHistory,outbox:encryptedOutbox};
  await activateVerifiedAccountVault({candidate:next,readBefore:readEncryptedAccountSnapshot,writeCandidate:(value,before)=>writeEncryptedAccountSnapshot(value,{transition:{schemaVersion:1,uid,startedAt:Date.now(),before}}),verifyCandidate:async()=>{const verify=await readEncryptedAccountSnapshot();await decryptLocal(verify.appState);for(const row of verify.history)await decryptLocal(row.value);for(const row of verify.outbox)await decryptLocal(row.payload);},commitCandidate:async()=>writeEncryptedAccountSnapshot(await readEncryptedAccountSnapshot()),restoreBefore:writeEncryptedAccountSnapshot});
  location.reload();return{restored:true};
}
const accountVaultOwner=createAccountVaultOwner({getIdentity:()=>getAccountE2EELifecycleState().manager,capturePayload:capturePortableAccountVaultPayload,activatePayload:activatePortableAccountVaultPayload});
async function queueOutboxMessage(conversationId,message){
  const db=await openDb();
  const c=state.conversations.find(x=>String(x.id)===String(conversationId));
  const encrypted=await encryptLocal({
    conversationId,
    messageId:message.id,
    text:message.text,
    time:message.time,
    disappearAfterSeconds:message.disappearAfterSeconds??null,
    disappearingPurgeVersion:message.disappearingPurgeVersion??null,
    cloud:!!message.cloud,
    conversation:c ? {
      id:c.id,
      name:c.name,
      type:c.type,
      cloud:!!c.cloud,
      peerUid:c.peerUid || c.uid || c.otherUid || null,
      preview:message.text,
      time:message.time,
      unread:0
    } : null
  });
  const tx=db.transaction("outbox","readwrite");
  tx.objectStore("outbox").put({
    id:message.id,
    conversationId,
    createdAt:Date.now(),
    payload:encrypted
  });
  await txDone(tx);
}
async function getOutboxRecords(){
  const db=await openDb();
  return idbRequest(db.transaction("outbox","readonly").objectStore("outbox").getAll());
}
async function removeOutboxMessage(id){
  const db=await openDb();
  const tx=db.transaction("outbox","readwrite");
  tx.objectStore("outbox").delete(id);
  await txDone(tx);
}
async function getOutboxMessage(id){
  const db=await openDb();
  return idbRequest(db.transaction("outbox","readonly").objectStore("outbox").get(id));
}
async function markOutboxSendAttempted(id){
  const db=await openDb();
  const tx=db.transaction("outbox","readwrite");
  const store=tx.objectStore("outbox");
  const record=await idbRequest(store.get(id));
  if(!record){tx.abort();throw new Error("Outbox record disappeared before send attempt marker.");}
  store.put({...record,sendAttempted:true});
  await txDone(tx);
}
async function decryptOutboxRecord(record){
  const payload=await decryptLocal(record.payload);
  return {
    ...payload,
    conversationId:payload.conversationId ?? payload.groupId ?? record.conversationId,
    groupId:payload.groupId ?? (payload.kind==="group-e2ee-v1"?(payload.conversationId ?? record.conversationId):undefined),
    messageId:payload.messageId ?? record.id,
    text:payload.text ?? "",
    time:payload.time ?? "",
    cloud:!!payload.cloud || payload.kind==="group-e2ee-v1",
    conversation:payload.conversation || null
  };
}
async function persistGroupOutboxPayload(payload){
  const db=await openDb(),conversationId=String(payload.groupId);
  const c=state.conversations.find(x=>String(x.id)===conversationId);
  const encrypted=await encryptLocal({...payload,conversationId,cloud:true,conversation:c?{id:c.id,name:c.name,type:"group",cloudGroup:true,preview:payload.text,time:payload.time,unread:0}:null});
  const tx=db.transaction("outbox","readwrite");
  tx.objectStore("outbox").put({id:payload.messageId,conversationId,createdAt:Date.now(),payload:encrypted});
  await txDone(tx);
}
function ensureQueuedMessageFromPayload(payload){
  const conversationId=payload.conversationId;
  let c=state.conversations.find(x=>String(x.id)===String(conversationId));
  if(!c && payload.conversation){
    c={...payload.conversation,id:conversationId};
    state.conversations.unshift(c);
  }
  if(!state.messages[conversationId]) state.messages[conversationId]=[];
  let m=state.messages[conversationId].find(x=>x.id===payload.messageId);
  if(!m){
    m={
      id:payload.messageId,
      mine:true,
      text:payload.text,
      time:payload.time,
      state:"queued",
      cloud:payload.cloud,
      disappearAfterSeconds:payload.disappearAfterSeconds??null,
      disappearingPurgeVersion:payload.disappearingPurgeVersion??null,
      serverBacked:false
    };
    state.messages[conversationId].push(m);
  }else if(!["sent","delivered","read"].includes(m.state)){
    m.state="queued";
    m.cloud=payload.cloud;
  }
  if(c){
    c.preview=messagePreview(payload.text) || c.preview;
    c.time=payload.time || c.time;
  }
  return {c,m};
}
async function restoreOutboxIntoState(){
  try{
    const records=await getOutboxRecords();
    for(const record of records){
      try{
        const payload=await decryptOutboxRecord(record);
        ensureQueuedMessageFromPayload(payload);
      }catch(err){
        console.warn("Could not restore queued message",record?.id,err);
      }
    }
  }catch(err){
    console.warn("Could not restore Outbox",err);
  }
}

function serializeLocalPurge(work){
  const run=localPurgeTail.then(work,work);
  localPurgeTail=run.catch(()=>{});
  return run;
}
async function purgeLocalDisappearingMessageTraces(uid,messageIds){
  const targetUid=String(uid||"").trim();
  const ids=[...new Set((messageIds||[]).map(x=>String(x||"").trim()).filter(Boolean))];
  if(!targetUid||!firebaseUser||String(firebaseUser.uid)!==targetUid)throw new Error("Active authenticated UID is required for local purge.");
  if(!ids.length)return{purgedMessageIds:[],outboxDeleted:0,historyUpdated:0};
  return serializeLocalPurge(async()=>{
    clearTimeout(persistTimer);persistTimer=null;
    const db=await openDb();
    const historyValues=await idbRequest(db.transaction("history","readonly").objectStore("history").getAll());
    const decoded=[];
    for(const value of historyValues){
      try{decoded.push(await decryptLocal(value));}catch(err){throw new Error("Local history decrypt failed during purge: "+String(err?.message||err));}
    }
    const plan=planPhysicalLocalMessagePurge({messagesByConversation:state.messages,historyRecords:decoded,outboxRecords:await getOutboxRecords(),purgeMessageIds:ids});
    state.messages=plan.messagesByConversation;
    const historyWrites=[];
    for(const record of plan.historyRecords){historyWrites.push({key:String(record.conversationId),value:await encryptLocal(record)});}
    const tx=db.transaction(["history","outbox"],"readwrite"),history=tx.objectStore("history"),outbox=tx.objectStore("outbox");
    for(const row of historyWrites)history.put(row.value,row.key);
    for(const id of plan.outboxDeleteIds)outbox.delete(id);
    await txDone(tx);
    for(const conversationId of Object.keys(state.messages))for(const messageId of ids)optimisticOutgoingProjection.release(conversationId,messageId);
    let attachmentUrlsReleased=0;
    const targetIds=new Set(ids);
    for(const [key,runtime] of [...attachmentRuntime.entries()]){
      const messageId=String(key).slice(String(key).lastIndexOf(":")+1);
      if(!targetIds.has(messageId))continue;
      if(runtime?.result?.url){releaseAttachmentResult(runtime.result);attachmentUrlsReleased++;}
      attachmentRuntime.delete(key);
    }
    await persistState();
    return{purgedMessageIds:ids,outboxDeleted:plan.outboxDeleteIds.length,historyUpdated:historyWrites.length,attachmentUrlsReleased};
  });
}

function isMessageHidden(conversationId,messageId){return(state.hiddenMessages[String(conversationId)]||[]).includes(String(messageId));}
async function deleteMessageForMe(conversationId,messageId){
  if(!firebaseUser)throw new Error("A signed-in account is required to delete this message.");
  const cid=String(conversationId),id=String(messageId),hidden=new Set(state.hiddenMessages[cid]||[]);hidden.add(id);state.hiddenMessages[cid]=[...hidden];
  await purgeLocalDisappearingMessageTraces(firebaseUser.uid,[id]);
  const c=state.conversations.find(x=>String(x.id)===cid),last=state.messages[cid]?.at(-1);
  if(c){c.preview=messagePreview(last?.text);c.time=last?.time||"";}
  await persistState();
}
function deleteMySentMessagesForEveryone(conversationId,messageKind,onProgress){
  const run=bulkMessageDeleteTail.then(async()=>{
    if(!firebaseUser)throw new Error("A signed-in account is required to delete sent messages.");
    if(!state.online)throw new Error("Connect to the internet before deleting sent messages for everyone.");
    const cid=String(conversationId||"");let total=0,rounds=0;
    while(rounds++<200){
      const result=await deleteCloudMyMessagesForEveryone(cid,messageKind);
      const ids=[...new Set((result?.deletedMessageIds||[]).map(String).filter(Boolean))];
      if(ids.length){bulkMessageDeleteProjection.reserve(cid,ids);await purgeLocalDisappearingMessageTraces(firebaseUser.uid,ids);total+=ids.length;onProgress?.(total);}
      if(!result?.hasMore)break;
    }
    if(rounds>200)throw new Error("Deletion stopped safely before exceeding the bounded operation limit. Select the action again to continue.");
    const c=state.conversations.find(x=>String(x.id)===cid),last=state.messages[cid]?.at(-1);
    if(c){c.preview=messagePreview(last?.text);c.time=last?.time||"";}
    await persistState();return total;
  });
  bulkMessageDeleteTail=run.catch(()=>{});return run;
}

function isConversationArchived(conversationId){return Number(state.archivedConversations[String(conversationId)]||0)>0;}
function listedConversations(){return state.conversations.filter(c=>state.archivedView?isConversationArchived(c.id):!isConversationArchived(c.id));}
async function setConversationArchived(conversationId,archived){
  const id=String(conversationId||"");if(!id)return;
  if(archived)state.archivedConversations[id]=Date.now();else delete state.archivedConversations[id];
  if(archived&&String(state.selectedId||"")===id)state.selectedId=null;
  await persistState();render();
}
async function purgeLocalConversationTraces(targetUid,conversationId){
  const uid=String(targetUid||""),id=String(conversationId||"");
  if(!uid||!firebaseUser||String(firebaseUser.uid)!==uid||!id)throw new Error("Active authenticated UID is required for conversation cleanup.");
  const reserved=(await getOutboxRecords()).filter(row=>String(row.conversationId||"")===id).map(row=>String(row.id));
  for(const messageId of reserved)outboxCancellationRequests.add(messageId);
  try{
    await outboxCycleTail.catch(()=>{});
    return await serializeLocalPurge(async()=>{
      clearTimeout(persistTimer);persistTimer=null;
      const db=await openDb(),outboxRows=await getOutboxRecords();
      const tx=db.transaction(["history","outbox"],"readwrite");
      tx.objectStore("history").delete(id);
      for(const row of outboxRows)if(String(row.conversationId||"")===id)tx.objectStore("outbox").delete(row.id);
      await txDone(tx);
      for(const message of state.messages[id]||[])optimisticOutgoingProjection.release(id,message.id);
      for(const [key,runtime] of [...attachmentRuntime.entries()]){
        if(!String(key).startsWith(`${id}:`))continue;
        if(runtime?.result?.url)releaseAttachmentResult(runtime.result);
        attachmentRuntime.delete(key);
      }
      composerStateByConversation.delete(id);delete state.messages[id];delete state.hiddenMessages[id];delete state.archivedConversations[id];
      state.conversations=state.conversations.filter(c=>String(c.id)!==id);
      if(String(cloudMessageConversationId||"")===id)stopCloudMessageSubscription();
      if(String(cloudGroupMessageConversationId||"")===id)stopCloudGroupMessageSubscription();
      if(String(state.selectedId||"")===id){state.selectedId=null;if(state.route==="chat"||state.route==="groupInfo")state.route="messages";}
      await persistState();
      return{outboxDeleted:outboxRows.filter(row=>String(row.conversationId||"")===id).length};
    });
  }finally{for(const messageId of reserved)outboxCancellationRequests.delete(messageId);}
}
function deleteConversationForEveryone(conversationId,conversationKind){
  const run=conversationDeleteTail.then(async()=>{
    if(!firebaseUser)throw new Error("A signed-in account is required to delete a conversation.");
    if(!state.online)throw new Error("Connect to the internet before permanently deleting a conversation.");
    const id=String(conversationId||"");
    const result=await deleteCloudConversationForEveryone(id,conversationKind);
    await purgeLocalConversationTraces(firebaseUser.uid,id);
    return result;
  });
  conversationDeleteTail=run.catch(()=>{});return run;
}

async function cacheCloudHistory(conversationId,messages){
  try{
    const db=await openDb();
    const encrypted=await encryptLocal({
      conversationId,
      messages,
      savedAt:Date.now()
    });
    const tx=db.transaction("history","readwrite");
    tx.objectStore("history").put(encrypted,String(conversationId));
    await txDone(tx);
  }catch(err){
    console.warn("Cloud history cache failed",conversationId,err);
  }
}
async function loadCloudHistory(){
  try{
    const db=await openDb();

    // Safari/iOS may auto-close an IndexedDB transaction as soon as control
    // returns to the event loop. Do not await one request and then issue
    // another request on the same transaction. A single getAll() request is
    // sufficient because each encrypted record contains its conversationId.
    const values=await idbRequest(
      db.transaction("history","readonly").objectStore("history").getAll()
    );

    for(const value of values){
      try{
        const saved=await decryptLocal(value);
        if(!saved?.conversationId || !Array.isArray(saved.messages)) continue;
        const id=saved.conversationId;
        const current=state.messages[id] || [];
        const pending=current.filter(m=>m.cloud && m.mine && ["queued","sending","failed"].includes(m.state));
        const savedIds=new Set(saved.messages.map(m=>m.id));
        state.messages[id]=[
          ...saved.messages,
          ...pending.filter(m=>!savedIds.has(m.id))
        ];
      }catch(err){
        console.warn("Could not restore cached cloud history",err);
      }
    }
  }catch(err){
    console.warn("Could not load cloud history cache",err);
  }
}

function cloudDisplayName(c){
  if(!c?.cloud || !firebaseUser) return c?.name || "Conversation";
  return c.name || "FIDUNIO contact";
}
function mergeCloudConversation(remote){
  const existing=state.conversations.find(c=>String(c.id)===String(remote.id));
  const item={
    id:remote.id,type:"direct",cloud:true,
    // peerUid is part of the conversation's durable identity for E2EE.
    // Never drop it while merging Firestore conversation discovery into
    // an older locally cached conversation.
    peerUid:remote.peerUid || existing?.peerUid || existing?.uid || existing?.otherUid || null,
    name:remote.name || existing?.name || "FIDUNIO contact",
    unread:existing?.unread || 0,
    preview:remote.preview || existing?.preview || "Cloud conversation",
    time:remote.time || existing?.time || ""
  };
  if(item.peerUid&&peerDisplayNames[item.peerUid])item.name=peerDisplayNames[item.peerUid];
  if(existing) Object.assign(existing,item);
  else state.conversations.unshift(item);
  if(!state.messages[item.id]) state.messages[item.id]=[];
  return existing || item;
}

async function loadPendingNotificationInbox(){
  if(notificationInboxLoadPromise)return notificationInboxLoadPromise;
  notificationInboxLoadPromise=(async()=>{
    const groups=groupPendingNotificationRoutes(await listPendingNotificationRoutes());
    if(!groups.length)return false;
    if(groups.length===1){pendingNotificationRoute=groups[0].route;pendingNotificationInboxMessageIds=groups[0].messageIds;return;}
    state.modal={type:"notificationInbox",options:groups.map(group=>({
      ...group,
      name:state.conversations.find(c=>String(c.id)===String(group.route.conversationId))?.name||"New message"
    }))};
    return true;
  })().catch(error=>console.warn("Pending notification inbox could not be read",error)).finally(()=>{notificationInboxLoadPromise=null;});
  return notificationInboxLoadPromise;
}
async function applyPendingHelpRoute(){
  if(!pendingHelpAlertId||!hydrated||!state.unlocked||!firebaseUser)return false;
  const alertId=pendingHelpAlertId;pendingHelpAlertId="";
  /* The chat notification of the same HELP must not pull the screen back to the regular chat afterwards. */
  const view=await helpOwner.viewForAlert(alertId);
  if(!view)return false;
  if(pendingNotificationRoute){
    const c=state.conversations.find(x=>String(x.id)===String(pendingNotificationRoute.conversationId));
    if(c&&await helpOwner.viewForConversation(c)){await consumePendingNotificationRoutes([...pendingNotificationInboxMessageIds,pendingNotificationRoute.messageId]).catch(()=>{});pendingNotificationInboxMessageIds=[];pendingNotificationRoute=null;}
  }
  state.route=view;state.modal=null;state.toolsOpen=false;
  return{help:true};
}
async function applyPendingNotificationRoute(){
  if(notificationRouteRunning||!hydrated||!state.unlocked||!firebaseUser)return false;
  if(!pendingNotificationRoute)await loadPendingNotificationInbox();
  if(!pendingNotificationRoute)return false;
  const route=pendingNotificationRoute;
  setUnlockTransitionStatus("Opening message…");
  notificationRouteRunning=true;
  try{
    let c=state.conversations.find(x=>String(x.id)===String(route.conversationId));
    const groupRoute=route.type==="group-message";
    // A cold iPhone launch can restore an older local conversation record before
    // the cloud-conversation subscription upgrades it. Never reject/consume the
    // route from that cache race: resolve questionable local metadata against
    // Firestore server authority first. A transient server failure is caught
    // below and leaves the installation-local route available for the next
    // serialized activation.
    if(groupRoute){
      const remote=await getCloudGroupFromServer(route.conversationId,firebaseUser.uid);
      if(!remote){firebaseError="That group message is no longer available.";await consumePendingNotificationRoutes([...pendingNotificationInboxMessageIds,route.messageId]);pendingNotificationInboxMessageIds=[];pendingNotificationRoute=null;history.replaceState(history.state,"",urlWithoutNotificationRoute(location.href));return false;}
      c=mergeCloudGroup(remote);
      if(!c?.cloudGroup||c?.type!=="group")return false;
      stopCloudMessageSubscription();beginCloudGroupMessageSubscription(c.id);
    }else{
      if(!c?.cloud||c?.cloudGroup||c?.type==="group"){
        const remote=await getCloudConversationFromServer(route.conversationId,firebaseUser.uid);
        if(!remote){await consumePendingNotificationRoutes([...pendingNotificationInboxMessageIds,route.messageId]);pendingNotificationInboxMessageIds=[];pendingNotificationRoute=null;history.replaceState(history.state,"",urlWithoutNotificationRoute(location.href));return false;}
        c=mergeCloudConversation(remote);
      }
      if(!c?.cloud||c?.cloudGroup||c?.type==="group")return false;
      stopCloudGroupMessageSubscription();beginCloudMessageSubscription(c.id,{force:true});
    }
    /* Owner 27 Nov: a chat notification that belongs to a HELP still going on opens the big HELP screen,
     * never the regular chat (the helper cannot know which of the notifications to tap). */
    const helpView=await helpOwner.viewForConversation(c);
    if(helpView){
      await consumePendingNotificationRoutes([...pendingNotificationInboxMessageIds,route.messageId]);
      pendingNotificationInboxMessageIds=[];pendingNotificationRoute=null;
      history.replaceState(history.state,"",urlWithoutNotificationRoute(location.href));
      state.route=helpView;state.modal=null;state.toolsOpen=false;
      return{help:true};
    }
    let messageReady=notificationMessageHasProjected(route);
    if(!messageReady){
      try{
        await awaitBoundedNotificationMessage(groupRoute?prioritizeGroupMessageForApp(c.id,route.messageId):prioritizeConversationMessage(c.id,firebaseUser.uid,route.messageId));
      }catch(err){
        if(groupRoute&&err?.code==="notification/not-found"){firebaseError="That group message is no longer available.";await consumePendingNotificationRoutes([...pendingNotificationInboxMessageIds,route.messageId]);pendingNotificationInboxMessageIds=[];pendingNotificationRoute=null;history.replaceState(history.state,"",urlWithoutNotificationRoute(location.href));return false;}
        console.warn("Notified message priority check did not complete before chat entry",err);
      }
      messageReady=notificationMessageHasProjected(route);
    }
    state.selectedId=c.id;state.route="chat";state.modal=null;state.toolsOpen=false;c.unread=0;
    await persistState();
    return{route,messageIds:[...pendingNotificationInboxMessageIds,route.messageId],messageReady};
  }catch(err){console.warn("Notification route could not be applied yet",err);return false;}
  finally{notificationRouteRunning=false;}
}
function awaitBoundedNotificationMessage(promise,timeoutMs=8000){
  let timer;
  return Promise.race([
    Promise.resolve(promise),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Notification message check timed out.")),timeoutMs);})
  ]).finally(()=>clearTimeout(timer));
}
function notificationMessageHasProjected(route){
  return !!route&&(state.messages[route.conversationId]||[]).some(message=>String(message.id)===String(route.messageId));
}
async function finalizePendingNotificationRoute(result){
  if(!result?.route)return;
  await consumePendingNotificationRoutes(result.messageIds);
  if(
    pendingNotificationRoute &&
    String(pendingNotificationRoute.conversationId)===String(result.route.conversationId) &&
    String(pendingNotificationRoute.messageId)===String(result.route.messageId)
  ){
    pendingNotificationInboxMessageIds=[];
    pendingNotificationRoute=null;
    history.replaceState(history.state,"",urlWithoutNotificationRoute(location.href));
  }
}
function notificationRouteHasRendered(route){
  const box=document.querySelector("#messageBox[data-conversation-id]");
  const messageMounted=[...document.querySelectorAll("#chatArea [data-message-id]")].some(row=>String(row.dataset.messageId)===String(route?.messageId));
  return !!route&&notificationMessageHasProjected(route)&&messageMounted&&state.route==="chat"&&String(state.selectedId)===String(route.conversationId)&&String(box?.dataset.conversationId||"")===String(route.conversationId);
}
function startAppActivationOwner(){
  appActivationPromise=(async()=>{
    // Coalesce simultaneous iOS lifecycle signals into one batch. A signal
    // raised while a batch is awaiting notification/auth work remains in the
    // queue and is drained by this same owner before it releases the mutex.
    await Promise.resolve();
    while(appActivationReasons.size){
      appActivationReasons.clear();
      state.online=navigator.onLine;
      const routed=(await applyPendingHelpRoute())||(await applyPendingNotificationRoute());
      ensureActiveCloudMessageSubscription(false);
      if(state.unlocked&&firebaseUser)void helpOwner.refreshReach();
      if(state.online&&firebaseUser)scheduleReconnectRecovery();
      render({background:!routed,entry:!!routed});
      if(routed?.messageReady&&notificationRouteHasRendered(routed.route))await finalizePendingNotificationRoute(routed);
    }
  })().catch(error=>console.warn("FIDUNIO activation owner failed",error)).finally(()=>{
    appActivationPromise=null;
    // A signal can be queued after the drain observes an empty set but before
    // this promise releases. Hand it to a new serialized owner synchronously;
    // never leave a cold-start Firebase/notification signal stranded.
    if(appActivationReasons.size)startAppActivationOwner();
  });
  return appActivationPromise;
}
function requestAppActivation(reason){
  appActivationReasons.add(String(reason||"unspecified"));
  return appActivationPromise||startAppActivationOwner();
}
function mergeCloudGroup(remote){
  const existing=state.conversations.find(c=>String(c.id)===String(remote.id));
  const remoteMembers=Array.isArray(remote?.members)?remote.members:null;
  const members=remoteMembers?.length?remoteMembers:Array.isArray(existing?.members)?existing.members:(remoteMembers||[]);
  const item={...remote,members,type:"group",cloudGroup:true,unread:existing?.unread||0,preview:remote.preview||existing?.preview||"Encrypted group",time:remote.time||existing?.time||""};
  if(existing)Object.assign(existing,item);else state.conversations.unshift(item);
  if(!state.messages[item.id])state.messages[item.id]=[];
  return existing||item;
}
function removeCloudGroupProjection(groupId){
  const id=String(groupId||"");
  if(!id)return false;
  const before=state.conversations.length;
  state.conversations=state.conversations.filter(c=>!(c.cloudGroup===true&&String(c.id)===id));
  if(state.conversations.length===before)return false;
  if(String(cloudGroupMessageConversationId||"")===id)stopCloudGroupMessageSubscription();
  for(const message of state.messages[id]||[])optimisticOutgoingProjection.release(id,message.id);
  for(const [key,runtime] of [...attachmentRuntime.entries()]){
    if(!String(key).startsWith(`${id}:`))continue;
    if(runtime?.result?.url)releaseAttachmentResult(runtime.result);
    attachmentRuntime.delete(key);
  }
  delete state.messages[id];
  delete state.hiddenMessages[id];
  if(String(state.selectedId||"")===id){state.selectedId=null;if(state.route==="chat"||state.route==="groupInfo")state.route="messages";}
  return true;
}
function cloudDirectIdsMissingFromAuthoritativeSnapshot(rows,meta={}){
  if(meta.fromCache===true||meta.hasPendingWrites===true)return[];
  const present=new Set((rows||[]).map(row=>String(row.id)));
  return state.conversations.filter(c=>c?.cloud===true&&c?.cloudGroup!==true&&!present.has(String(c.id))).map(c=>String(c.id));
}
function removeCloudDirectProjection(conversationId){
  const id=String(conversationId||"");
  if(!id)return false;
  const before=state.conversations.length;
  state.conversations=state.conversations.filter(c=>!(c.cloud===true&&c.cloudGroup!==true&&String(c.id)===id));
  if(state.conversations.length===before)return false;
  if(String(cloudMessageConversationId||"")===id)stopCloudMessageSubscription();
  for(const message of state.messages[id]||[])optimisticOutgoingProjection.release(id,message.id);
  delete state.messages[id];delete state.hiddenMessages[id];delete state.archivedConversations[id];composerStateByConversation.delete(id);
  if(String(state.selectedId||"")===id){state.selectedId=null;if(state.route==="chat")state.route="messages";}
  return true;
}
function reconcileCloudGroupSnapshot(rows,meta={}){
  rows=rows||[];
  rows.forEach(mergeCloudGroup);
  const removed=cloudGroupIdsMissingFromAuthoritativeSnapshot(state.conversations,rows,meta);
  for(const id of removed){removeCloudGroupProjection(id);if(firebaseUser)void purgeLocalConversationTraces(firebaseUser.uid,id).catch(err=>console.warn("Deleted group local cleanup failed",err));}
  return removed;
}
function beginCloudGroupSubscription(){
  if(cloudGroupUnsub){cloudGroupUnsub();cloudGroupUnsub=null;}
  if(!firebaseUser)return;
  cloudGroupSyncPending=true;
  cloudGroupUnsub=subscribeMyGroups(firebaseUser.uid,(rows,meta={})=>{cloudGroupSyncPending=false;cloudGroupSubscriptionError="";reconcileCloudGroupSnapshot(rows,meta);if(meta.fromCache!==true&&meta.hasPendingWrites!==true)ensureActiveCloudMessageSubscription(false);persistSoon();if(state.route==="messages"||state.route==="chat"||state.route==="groupInfo")render({background:true});},err=>{cloudGroupSyncPending=false;cloudGroupSubscriptionError=err?.message||String(err);if(state.route==="messages"||state.route==="chat"||state.route==="groupInfo")render({background:true});});
}
/* Profile pictures and the "online" mark (owner, 4 and 23 Dec). Both come from the same live profile documents
 * the display names already use (no extra listeners). The screen is redrawn only when what it shows changes. */
let featuresQueue=Promise.resolve();
function loadFidunioFeaturesSerial(uid){const run=()=>loadFidunioFeatures(uid,()=>firebaseUser?.uid===uid);featuresQueue=featuresQueue.then(run,run);return featuresQueue;}
async function loadFidunioFeatures(uid,still=()=>true){
  const next=await readFidunioFeatures();
  if(!still())return;
  const callsChanged=!!fidunioFeatures.calls!==!!next.calls;
  fidunioFeatures=next;
  if(next.calls)scheduleCallSync();
  /* Calls (27 Dec): the switch can arrive after a chat is already on screen (it is read last at start-up);
   * draw the screen again so the call button and call lines follow the switch. */
  if(callsChanged&&state.unlocked&&state.route==="chat")render();
  if(next.presence)await presenceOwner.start(uid);else if(presenceOwner.enabled)await presenceOwner.stop();
  presenceShownKey="";refreshPeerMarks();
}
function peerProfileFor(c){return c&&c.type!=="group"&&!c.cloudGroup&&c.peerUid?peerProfiles[String(c.peerUid)]||null:null;}
function peerIsOnline(c){return fidunioFeatures.presence&&presenceIsOnline(peerProfileFor(c));}
function safePictureUrl(u){u=String(u||"");return /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(u)||/^https:\/\/[^\s"'<>]+$/i.test(u)?u:"";}
function avatarInner(c,fallbackName){
  const pic=safePictureUrl(peerProfileFor(c)?.photoURL);
  const face=pic?`<img class="avatar-img" src="${esc(pic)}" alt="">`:initials(fallbackName||c?.name||"FIDUNIO");
  return face+(peerIsOnline(c)?'<span class="presence-dot" role="img" aria-label="Online"></span>':"");
}
function peerMarksKey(){
  const parts=[];
  for(const [uid,p] of Object.entries(peerProfiles||{}))parts.push(uid+":"+(safePictureUrl(p?.photoURL)?String(p.photoURL).length+String(p.photoURL).slice(-12):"")+":"+(fidunioFeatures.presence&&presenceIsOnline(p)?1:0));
  return parts.sort().join("|");
}
function chatHeaderStatusMarkup(c){return peerIsOnline(c)?'<span class="secure presence-online">● Online</span>':`<span class="secure">● ${c.cloud?"Cloud":isGroup(c)?`${c.members.length} members • Secure`:"Secure"}</span>`;}
/* A background redraw keeps the open chat's header as it is, so the header's status line is put right here. */
function patchChatHeaderStatus(){
  const c=state.route==="chat"?currentConversation():null,el=document.querySelector(".chat-header-title .secure");
  if(!c||!el)return;
  const wrap=document.createElement("div");wrap.innerHTML=chatHeaderStatusMarkup(c);
  const next=wrap.firstElementChild;if(next&&next.outerHTML!==el.outerHTML)el.replaceWith(next);
}
function refreshPeerMarks(){
  const key=peerMarksKey();
  if(key===presenceShownKey)return;
  presenceShownKey=key;
  if(state.unlocked&&(state.route==="messages"||state.route==="chat")){render({background:true});patchChatHeaderStatus();}
}
/* Someone who stops writing drops to offline by itself: look again every 30 s. */
setInterval(()=>{if(fidunioFeatures.presence&&document.visibilityState==="visible")refreshPeerMarks();},30000);
function stopPeerDisplayNameSubscription(){
  try{peerDisplayNameUnsub();}catch{}
  peerDisplayNameUnsub=()=>{};
  peerDisplayNameKey="";
  peerDisplayNames={};
  peerProfiles={};
}
function syncPeerDisplayNameSubscription(rows){
  const uids=[...new Set((rows||[]).map(r=>r?.peerUid).filter(Boolean))].sort();
  const key=uids.join("|");
  if(key===peerDisplayNameKey)return;
  stopPeerDisplayNameSubscription();
  peerDisplayNameKey=key;
  if(!uids.length)return;
  peerDisplayNameUnsub=subscribeUserDisplayNames(uids,names=>{
    peerDisplayNames=names||{};
    let changed=false;
    for(const c of state.conversations){
      const name=c?.peerUid?peerDisplayNames[c.peerUid]:null;
      if(name&&c.name!==name){c.name=name;changed=true;}
    }
    if(changed){persistSoon();if(state.route==="messages"||state.route==="chat")render({background:true});}
  },err=>console.warn("FIDUNIO peer display-name sync unavailable",err),profiles=>{peerProfiles=profiles||{};refreshPeerMarks();});
}
function stopCloudMessageSubscription(){
  if(cloudMessageUnsub){ cloudMessageUnsub(); cloudMessageUnsub=null; }
  cloudMessageConversationId=null;
}
function stopCloudGroupMessageSubscription(){
  groupMessageStreamLifecycle.close();
  closeGroupForApp();
  cloudGroupMessageConversationId=null;
}
function beginCloudConversationSubscription(){
  if(cloudConversationUnsub){cloudConversationUnsub();cloudConversationUnsub=null;}
  if(!firebaseUser) return;
  cloudConversationSyncPending=true;
  cloudConversationUnsub=subscribeMyConversations(firebaseUser.uid,(rows,meta={})=>{
    cloudConversationSyncPending=false;
    rows.forEach(mergeCloudConversation);
    const removed=cloudDirectIdsMissingFromAuthoritativeSnapshot(rows,meta);
    for(const id of removed){removeCloudDirectProjection(id);void purgeLocalConversationTraces(firebaseUser.uid,id).catch(err=>console.warn("Deleted direct-chat local cleanup failed",err));}
    syncPeerDisplayNameSubscription(rows);
    // A restored Firestore conversation may repair peerUid for an older
    // local record. Reattach the active chat listener after reconciliation.
    ensureActiveCloudMessageSubscription();
    persistSoon();
    if(state.route==="messages" || state.route==="chat") render({background:true});
  }, err=>{
    cloudConversationSyncPending=false;
    firebaseError=plainSendProblem(err);
    if(state.route==="settings") render({background:true});
    else if(state.route==="messages"||state.route==="chat")render({background:true});
  });
}
function stopBlockedUsersSubscription(){
  if(blockedUsersUnsub){blockedUsersUnsub();blockedUsersUnsub=null;}
  blockedUserIds=new Set();
}
function beginBlockedUsersSubscription(){
  stopBlockedUsersSubscription();
  if(!firebaseUser)return;
  blockedUsersUnsub=subscribeFidunioBlockedUsers(firebaseUser.uid,rows=>{
    blockedUserIds=new Set((rows||[]).map(row=>String(row.blockedUid||"")).filter(Boolean));
    const active=currentConversation();
    if(active?.cloud&&!active?.cloudGroup&&blockedUserIds.has(String(active.peerUid||""))){
      state.toolsOpen=false;
      void reconcileVisibleDirectRead(active.id,{forceServer:false});
    }
    if(state.route==="chat"||state.route==="messages")render({background:true});
  },err=>console.warn("FIDUNIO blocked-user sync unavailable",err));
}
function directConversationBlockedByMe(conversation){
  return !!(conversation?.cloud&&!conversation?.cloudGroup&&conversation?.peerUid&&blockedUserIds.has(String(conversation.peerUid)));
}
function blockedDirectMessage(){
  return "You blocked this user. Unblock them in Settings → Safety to send direct messages.";
}
const directReadReconcilePromises=new Map();
function reconcileVisibleDirectRead(conversationId,{forceServer=false}={}){
  const id=String(conversationId||"");
  if(!id||!firebaseUser||document.visibilityState!=="visible"||state.route!=="chat"||String(state.selectedId)!==id)return Promise.resolve(false);
  const visibleConversation=state.conversations.find(row=>String(row.id)===id);if(directConversationBlockedByMe(visibleConversation))return Promise.resolve(false);
  const hasUnreadIncoming=(state.messages[id]||[]).some(message=>!message.mine&&message.state!=="read");
  if(!forceServer&&!hasUnreadIncoming)return Promise.resolve(false);
  const running=directReadReconcilePromises.get(id);
  if(running)return running;
  const task=(async()=>{
    try{
      await markCloudConversationRead(id);
      if(firebaseError.startsWith("Read receipt failed:"))firebaseError="";
      return true;
    }catch(err){
      console.warn("Read receipt failed",err);firebaseError="Read receipt failed: not sent yet. FIDUNIO keeps trying.";
      return false;
    }finally{
      directReadReconcilePromises.delete(id);
      if(state.route==="chat"&&String(state.selectedId)===id)render({background:true});
    }
  })();
  directReadReconcilePromises.set(id,task);
  return task;
}
function ensureActiveCloudMessageSubscription(force=false){
  if(!firebaseUser || state.route!=="chat") return;
  const c=state.conversations.find(x=>String(x.id)===String(state.selectedId));
  if(c?.cloudGroup){stopCloudMessageSubscription();beginCloudGroupMessageSubscription(c.id);}
  else if(c?.cloud){stopCloudGroupMessageSubscription();beginCloudMessageSubscription(c.id,{force});void reconcileVisibleDirectRead(c.id,{forceServer:true});}
}
function beginCloudGroupMessageSubscription(groupId){
  const wanted=String(groupId||"");
  if(!firebaseUser||!wanted)return;
  if(groupMessageStreamLifecycle.canReuse(wanted)&&String(cloudGroupMessageConversationId||"")===wanted)return;
  stopCloudGroupMessageSubscription();
  const token=groupMessageStreamLifecycle.open(wanted);
  cloudGroupMessageConversationId=wanted;
  openGroupForApp(groupId,{
    isOpen:()=>document.visibilityState==="visible"&&state.route==="chat"&&String(state.selectedId)===String(groupId),
    onRows:async (rows,meta={})=>{
      if(!groupMessageStreamLifecycle.isCurrent(token))return;
      rows=(rows||[]).filter(m=>!isMessageHidden(groupId,m.id));
      const existing=(state.messages[groupId]||[]).filter(m=>!isMessageHidden(groupId,m.id));
      const outboxIds=meta.partial===true?[]:(await getOutboxRecords()).map(x=>x.id);
      if(!groupMessageStreamLifecycle.isCurrent(token))return;
      const projection=meta.partial===true
        ?planPartialDirectMessageProjection(existing,rows)
        :planAuthoritativeMessageProjection({existingRows:existing,remoteRows:rows,snapshotMeta:meta,outboxMessageIds:outboxIds});
      if(projection.authoritative&&projection.purgeMessageIds.length)await purgeLocalDisappearingMessageTraces(firebaseUser.uid,projection.purgeMessageIds);
      if(!groupMessageStreamLifecycle.isCurrent(token))return;
      const bulkProjection=bulkMessageDeleteProjection.project(groupId,projection.rows,{authoritative:projection.authoritative,authoritativeRemoteIds:rows.map(message=>message.id)});
      state.messages[groupId]=optimisticOutgoingProjection.project(groupId,bulkProjection.rows,{isHidden:messageId=>isMessageHidden(groupId,messageId)});
      reconcileWebReactionPreviews(groupId,rows);
      const c=state.conversations.find(x=>String(x.id)===String(groupId)),last=state.messages[groupId].at(-1);
      if(c&&last){c.preview=messagePreview(last.text);c.time=last.time;}
      else if(c&&bulkProjection.affected){c.preview="";c.time="";}
      if(meta.partial!==true)groupMessageStreamLifecycle.confirmServerSnapshot(token,meta);
      if(conversationOnScreen(groupId))render({background:true});
      if(pendingNotificationRoute&&notificationMessageHasProjected(pendingNotificationRoute))void requestAppActivation("notification-message-projected");
      if(meta.partial===true)return{projectedMessageIds:state.messages[groupId].map(message=>String(message.id))};
      await cacheCloudHistory(groupId,state.messages[groupId]);await persistState();
    },
    onError:(err,context={})=>{
      const outcome=groupMessageStreamLifecycle.reject(token,err,context);
      if(!outcome.accepted)return;
      if(outcome.terminal){closeGroupForApp();cloudGroupMessageConversationId=null;}
      if(state.route==="chat"&&String(state.selectedId)===wanted)render({background:true});
    }
  });
}

/* FIDUNIO direct-message E2EE foundation */
const E2EE_VERSION=1;
let deviceKeyPair=null;
let e2eePublishPromise=null;
const peerKeyCache=new Map();
function b64(bytes){ let s=""; const u8=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes); for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode(...u8.subarray(i,i+0x8000)); return btoa(s); }
function unb64(s){ const bin=atob(s),out=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i); return out; }
let deviceIdentityMaterialPromise=null;
async function ensureStableDeviceIdentityMaterial(){
  if(deviceIdentityMaterialPromise)return deviceIdentityMaterialPromise;
  deviceIdentityMaterialPromise=(async()=>{
    const db=await openDb();
    const store=db.transaction("meta","readonly").objectStore("meta");
    const keyReq=store.get("e2ee-device-keypair-v1");
    const identityReq=store.get("e2ee-device-identity-v1");
    const [existingKeyPair,existingIdentity]=await Promise.all([idbRequest(keyReq),idbRequest(identityReq)]);
    const hasKeyPair=!!(existingKeyPair?.privateKey&&existingKeyPair?.publicKey&&existingKeyPair?.publicJwk);
    const hasIdentity=!!existingIdentity?.deviceId;
    if(hasKeyPair!==hasIdentity){
      throw new Error("FIDUNIO E2EE identity is incomplete. A deliberate device reset is required; automatic key rotation is blocked.");
    }
    if(hasKeyPair){
      deviceKeyPair=existingKeyPair;
      return{keyPair:existingKeyPair,identity:existingIdentity};
    }
    const kp=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},false,["deriveBits"]);
    const publicJwk=await crypto.subtle.exportKey("jwk",kp.publicKey);
    const createdAt=Date.now();
    const keyPair={privateKey:kp.privateKey,publicKey:kp.publicKey,publicJwk,createdAt};
    const identity={
      deviceId:crypto.randomUUID ? crypto.randomUUID() : `dev-${createdAt}-${b64(crypto.getRandomValues(new Uint8Array(12))).replace(/[^a-zA-Z0-9]/g,"")}`,
      createdAt
    };
    const tx=db.transaction("meta","readwrite");
    const writeStore=tx.objectStore("meta");
    writeStore.put(keyPair,"e2ee-device-keypair-v1");
    writeStore.put(identity,"e2ee-device-identity-v1");
    await txDone(tx);
    deviceKeyPair=keyPair;
    return{keyPair,identity};
  })().catch(err=>{deviceIdentityMaterialPromise=null;throw err;});
  return deviceIdentityMaterialPromise;
}
async function getOrCreateDeviceKeyPair(){
  return (await ensureStableDeviceIdentityMaterial()).keyPair;
}
function canonicalPublicJwk(jwk){
  return JSON.stringify({kty:jwk?.kty||"",crv:jwk?.crv||"",x:jwk?.x||"",y:jwk?.y||""});
}
async function publicKeyFingerprint(jwk){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(canonicalPublicJwk(jwk)));
  return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
}
function formatFingerprint(fp){
  return String(fp||"").match(/.{1,4}/g)?.join(" ")||"";
}
function shortDeviceId(id){
  const s=String(id||"");
  return s.length>12 ? `${s.slice(0,8)}…${s.slice(-4)}` : s;
}
function peerTrustRecord(peerUid){
  if(!peerUid) return null;
  return state.peerTrust?.[peerUid] || null;
}
function peerTrustStatus(peerUid){
  const t=peerTrustRecord(peerUid);
  if(!t?.observedFingerprint) return "unknown";
  if(t.verifiedFingerprint && t.verifiedFingerprint===t.observedFingerprint) return "verified";
  if(t.verifiedFingerprint && t.verifiedFingerprint!==t.observedFingerprint) return "changed";
  return t.previousFingerprint && t.previousFingerprint!==t.observedFingerprint ? "changed-unverified" : "unverified";
}
async function observePeerPublicKey(peerUid,jwk){
  if(!peerUid||!jwk) return null;
  if(!state.peerTrust || typeof state.peerTrust!=="object") state.peerTrust={};
  const fp=await publicKeyFingerprint(jwk);
  const prior=state.peerTrust[peerUid];
  if(!prior){
    state.peerTrust[peerUid]={
      observedFingerprint:fp,
      firstSeenAt:Date.now(),
      lastSeenAt:Date.now(),
      verifiedFingerprint:null,
      verifiedAt:null
    };
    await persistState();
    return state.peerTrust[peerUid];
  }
  if(prior.observedFingerprint!==fp){
    state.peerTrust[peerUid]={
      ...prior,
      previousFingerprint:prior.observedFingerprint||null,
      observedFingerprint:fp,
      changedAt:Date.now(),
      lastSeenAt:Date.now()
    };
    await persistState();
  }else{
    prior.lastSeenAt=Date.now();
  }
  return state.peerTrust[peerUid];
}
async function verifyCurrentPeerKey(peerUid){
  const t=peerTrustRecord(peerUid);
  if(!t?.observedFingerprint) throw new Error("No current contact key is available to verify.");
  state.peerTrust[peerUid]={
    ...t,
    verifiedFingerprint:t.observedFingerprint,
    verifiedAt:Date.now(),
    previousFingerprint:null,
    changedAt:null
  };
  await persistState();
}
function currentConversationSecurityStatus(c=currentConversation()){
  if(!c?.cloud || !c?.peerUid) return "not-applicable";
  return peerTrustStatus(c.peerUid);
}
async function getOrCreateDeviceIdentity(){
  const {keyPair:kp,identity}=await ensureStableDeviceIdentityMaterial();
  const fingerprint=await publicKeyFingerprint(kp.publicJwk);
  deviceSecurityInfo={
    ...identity,
    publicJwk:kp.publicJwk,
    fingerprint,
    label:"FIDUNIO Web device"
  };
  return deviceSecurityInfo;
}
async function deriveDirectKey(peerPublicJwk,conversationId){
  const mine=await getOrCreateDeviceKeyPair();
  const peer=await crypto.subtle.importKey("jwk",peerPublicJwk,{name:"ECDH",namedCurve:"P-256"},false,[]);
  const bits=await crypto.subtle.deriveBits({name:"ECDH",public:peer},mine.privateKey,256);
  const base=await crypto.subtle.importKey("raw",bits,"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:new TextEncoder().encode("FIDUNIO-E2EE-v1"),info:new TextEncoder().encode(String(conversationId))},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function encryptCloudText(text,peerPublicJwk,conversationId){
  const key=await deriveDirectKey(peerPublicJwk,conversationId),iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode(String(conversationId))},key,new TextEncoder().encode(text));
  return {e2ee:E2EE_VERSION,ciphertext:b64(cipher),iv:b64(iv)};
}
async function decryptCloudText(row,peerPublicJwk,conversationId){
  if(!row?.e2ee||!row?.ciphertext||!row?.iv)return row?.text||"";
  const key=await deriveDirectKey(peerPublicJwk,conversationId);
  const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(row.iv),additionalData:new TextEncoder().encode(String(conversationId))},key,unb64(row.ciphertext));
  return new TextDecoder().decode(plain);
}
async function resolvePeerUidForConversation(conversationId){
  const c=state.conversations.find(x=>String(x.id)===String(conversationId));
  let peerUid=c?.peerUid || c?.uid || c?.otherUid || null;
  if(peerUid || !firebaseUser) return peerUid;

  // Repair older local conversation records that predate peerUid. The
  // Firestore conversation document is authoritative for membership, so we
  // can recover the other member without asking the user to copy an ID again.
  try{
    const remote=await getCloudConversation(conversationId,firebaseUser.uid);
    if(remote){
      const repaired=mergeCloudConversation(remote);
      peerUid=repaired?.peerUid || remote.peerUid || null;
      if(peerUid) await persistState();
    }
  }catch(err){
    console.warn("Could not repair cloud conversation peer identity",conversationId,err);
  }
  return peerUid;
}
async function peerPublicKeyForConversation(conversationId,{refresh=false}={}){
  const peerUid=await resolvePeerUidForConversation(conversationId);
  if(!peerUid)return null;
  if(!refresh && peerKeyCache.has(peerUid))return peerKeyCache.get(peerUid);
  try{
    const profile=await getCloudUserProfile(peerUid);
    const jwk=profile?.e2eePublicJwk||null;
    if(jwk){
      await observePeerPublicKey(peerUid,jwk);
      peerKeyCache.set(peerUid,jwk);
    }
    return jwk;
  }catch{return null;}
}
async function publishMyE2EEKey(){
  if(!firebaseUser)return;
  if(e2eePublishPromise)return e2eePublishPromise;
  const publishingUid=firebaseUser.uid;
  e2eePublishPromise=(async()=>{
    const identity=await getOrCreateDeviceIdentity();
    if(!firebaseUser||firebaseUser.uid!==publishingUid)return;

    // Compatibility publication updates the same authenticated account only.
    await publishCloudE2EEPublicKey(publishingUid,identity.publicJwk);

    // Device registration is idempotent because the stable deviceId is the
    // Firestore document ID. App restarts/updates update this record; they do
    // not create a replacement device identity.
    try{
      await publishCloudE2EEDevice(publishingUid,identity);
      myRegisteredDevices=await getCloudUserDevices(publishingUid);
      deviceRegistryStatus="registered";
    }catch(err){
      deviceRegistryStatus=err?.message||String(err);
      console.warn("Device registry publication failed",err);
    }
    if(state.route==="settings")render({background:true});
  })().finally(()=>{e2eePublishPromise=null;});
  return e2eePublishPromise;
}

function beginCloudMessageSubscription(conversationId,{force=false}={}){
  const wanted=String(conversationId);
  if(
    !force &&
    cloudMessageUnsub &&
    String(cloudMessageConversationId)===wanted
  ){
    void reconcileVisibleDirectRead(wanted,{forceServer:true});
    return;
  }

  stopCloudMessageSubscription();
  const c=state.conversations.find(x=>String(x.id)===wanted);
  if(!c?.cloud || !firebaseUser) return;

  cloudMessageConversationId=wanted;
  cloudMessageUnsub=subscribeConversationMessages(
    conversationId,
    firebaseUser.uid,
    async (rows,meta={})=>{
      rows=(rows||[]).filter(m=>!isMessageHidden(conversationId,m.id));
      const existing=(state.messages[conversationId]||[]).filter(m=>!isMessageHidden(conversationId,m.id));
      const existingById=new Map(existing.map(message=>[String(message.id),message]));
      // Plain direct messages must reach display/receipt processing without
      // waiting for obsolete compatibility-key lookup. Load that key only if
      // this snapshot actually contains a legacy encrypted row.
      let peerKey=null;
      if(rows.some(m=>m.e2ee&&m.e2ee!==3)){
        try{peerKey=await peerPublicKeyForConversation(conversationId,{refresh:true});}catch{}
      }
      const remote=[];
      for(const m of rows){
        let text=m.text||"";
        if(m.e2ee===3){
          const prior=existingById.get(String(m.id));
          // Direct-message ciphertext is immutable after create; Firestore rules
          // permit only recipient receipt fields to change. Reuse the already
          // authenticated plaintext for known IDs and decrypt only newly arrived
          // (or previously unavailable) rows.
          /* An edited message (owner, 23 Dec) carries a new editedAt: decrypt it again. */
          const editedMs=typeof m.editedAt?.toMillis==="function"?m.editedAt.toMillis():0;
          if(prior?.cloud&&prior.text&&!prior.text.startsWith("[Encrypted message")&&Number(prior.editedAtMs||0)===editedMs)text=prior.text;
          else try{text=await decryptAccountDirectMessage({uid:firebaseUser.uid,peerUid:c.peerUid,conversationId,messageId:m.id,row:m});}
          catch{text="[Encrypted message — account encryption unavailable]";}
        }else if(m.e2ee){
          if(peerKey){try{text=await decryptCloudText(m,peerKey,conversationId);}catch{text="[Encrypted message — key unavailable]";}}
          else text="[Encrypted message — key unavailable]";
        }
        if(m.e2ee!==3)text="[Warning: This older message is not protected by current E2EE v3] "+text;
        remote.push({id:m.id,mine:m.senderUid===firebaseUser.uid,sender:m.senderName||"",text,time:m.timeLabel||"",createdAt:m.createdAt?.toDate?.()||m.createdAt||null,state:m.state||"sent",cloud:true,e2ee:!!m.e2ee,editedAtMs:typeof m.editedAt?.toMillis==="function"?m.editedAt.toMillis():0,senderDeviceId:m.senderDeviceId||null,disappearAfterSeconds:m.disappearAfterSeconds??null,disappearingPurgeVersion:m.disappearingPurgeVersion??null,reactions:m.reactions&&typeof m.reactions==="object"?m.reactions:{}});
      }

      // A keyed notification row is a non-authoritative merge and cannot
      // purge Outbox state, so it must not wait on IndexedDB before display.
      const outboxIds=meta.partial===true?[]:(await getOutboxRecords()).map(x=>x.id);
      const projection=meta.partial===true
        ?planPartialDirectMessageProjection(existing,remote)
        :planAuthoritativeMessageProjection({existingRows:existing,remoteRows:remote,snapshotMeta:meta,outboxMessageIds:outboxIds});
      if(projection.authoritative&&projection.purgeMessageIds.length)await purgeLocalDisappearingMessageTraces(firebaseUser.uid,projection.purgeMessageIds);
      const bulkProjection=bulkMessageDeleteProjection.project(conversationId,projection.rows,{authoritative:projection.authoritative,authoritativeRemoteIds:remote.map(message=>message.id)});
      const merged=[...bulkProjection.rows];
      state.messages[conversationId]=merged;
      reconcileWebReactionPreviews(conversationId,remote);

      const last=merged.at(-1);
      if(last){
        c.preview=messagePreview(last.text);
        c.time=last.time;
      }
      else if(bulkProjection.affected){c.preview="";c.time="";}

      // Visible projection is not subordinate to IndexedDB durability or the
      // server-backed Read-receipt recovery. The central render owner patches
      // the mounted chat while preserving its composer and transient viewport.
      if(conversationOnScreen(conversationId))render({background:true});
      if(pendingNotificationRoute&&notificationMessageHasProjected(pendingNotificationRoute))void requestAppActivation("notification-message-projected");

      // The Firebase stream owner runs these maintenance steps only after
      // checking for notification priority and newer snapshots. They remain
      // serialized, but cannot be placed ahead of a newly notified message.
      return{
        value:{projectedMessageIds:merged.map(message=>String(message.id))},
        maintenance:[
          async()=>{await cacheCloudHistory(conversationId,merged);},
          async()=>{await persistState();},
          async()=>{await reconcileVisibleDirectRead(conversationId);},
          async()=>{if(state.route==="chat"&&String(state.selectedId)===String(conversationId))render({background:true});}
        ]
      };
    },
    err=>{
      firebaseError=plainSendProblem(err);
      if(state.route==="settings") render({background:true});
    }
  );
}
function planPartialDirectMessageProjection(existingRows,priorityRows){
  const byId=new Map((existingRows||[]).map(message=>[String(message.id),message]));
  for(const message of priorityRows||[]){
    const id=String(message.id||"");if(!id)continue;
    const prior=byId.get(id);
    byId.set(id,prior?{...prior,...message,serverBacked:true}:{...message,serverBacked:true});
  }
  return{rows:[...byId.values()],purgeMessageIds:[],purgeOutboxMessageIds:[],authoritative:false};
}
/* HELP alerts (2026-11-24). helpOwner owns HELP state and screens; app.js only hands it these. */
async function sendHelpText(peerUid,text){
  const remote=await startDirectConversation(peerUid);
  mergeCloudConversation(remote);
  const conversationId=String(remote.id);
  const c=state.conversations.find(row=>String(row.id)===conversationId);
  if(!c)throw new Error("HELP contact conversation is unavailable.");
  const m={id:crypto.randomUUID(),mine:true,text,time:nowTime(),createdAt:new Date(),state:state.online?"sending":"queued",cloud:true};
  if(!state.messages[conversationId])state.messages[conversationId]=[];
  state.messages[conversationId].push(m);
  c.preview=messagePreview(text);c.time=m.time;
  await queueOutboxMessage(conversationId,m);
  await persistState();
  render({background:true});
  /* Same as a typed message: the Outbox is authoritative, then send it now when online. */
  if(state.online)await flushQueuedAfterAuthoritativeReconcile();
}
/* HELP chat helpers (KISS HELP, 2026-11-25): with one HELP contact the HELP chat is the direct
 * chat; with two or more it is one encrypted group "HELP — <child's profile name>". */
async function sendHelpGroupText(groupId,text){
  const c=state.conversations.find(row=>row.cloudGroup&&String(row.id)===String(groupId));
  if(!c)throw new Error("HELP chat is unavailable.");
  const m={id:crypto.randomUUID(),mine:true,text,time:nowTime(),createdAt:new Date(),state:state.online?"sending":"queued",cloud:true,group:true};
  if(!state.messages[c.id])state.messages[c.id]=[];
  optimisticOutgoingProjection.stage(c.id,m);
  state.messages[c.id].push(m);
  c.preview=messagePreview(text);c.time=m.time;
  await queueGroupTextForApp({groupId:c.id,messageId:m.id,text,time:m.time,disappearAfterSeconds:null,persistEncryptedOutbox:persistGroupOutboxPayload});
  await persistState();
  render({background:true});
  /* 1.1.91 (simulator, 25 Dec): one database hiccup left the HELP group message at "Sending…" for over 40 s while
   * the library waited to re-send. If it is still not sent after 8 s (and again after 20 s), re-send at once. */
  for(const after of [8000,20000])setTimeout(()=>{const row=(state.messages[c.id]||[]).find(x=>x.id===m.id);if(row&&row.state==="sending"){console.warn("HELP group message still sending; reconnecting to re-send now");nudgeCloudConnection().catch(()=>{});}},after);
  if(state.online)await flushQueuedAfterAuthoritativeReconcile();
}
function findHelpGroup(ownerUid){
  const c=state.conversations.find(row=>row.cloudGroup&&String(row.ownerUid||"")===String(ownerUid)&&String(row.name||"").startsWith(HELP_GROUP_PREFIX));
  return c?String(c.id):null;
}
async function ensureHelpGroup(helperUids,myName){
  const me=String(firebaseUser?.uid||"");
  if(!me||helperUids.length<2)return null;
  let gid=findHelpGroup(me);
  if(!gid){
    const group=await createCloudGroup(HELP_GROUP_PREFIX+String(myName||"FIDUNIO member").slice(0,100),helperUids);
    mergeCloudGroup(group);persistSoon();return String(group.id);
  }
  const c=state.conversations.find(row=>String(row.id)===gid);
  const now=new Set((c?.members||[]).map(m=>String(m.id)));
  for(const uid of helperUids)if(!now.has(String(uid)))await addGroupMemberForApp(gid,uid);
  for(const uid of now)if(uid!==me&&!helperUids.includes(uid))await removeGroupMemberForApp(gid,uid);
  return gid;
}
/* Option A: the big HELP screen shows the HELP conversation itself. Make it the selected conversation (route
 * unchanged) and start its message stream, exactly as opening the chat would; returns its id. */
async function watchHelpConversation({direct,group}={}){
  if(group){
    const id=String(group);
    if(!state.conversations.some(row=>String(row.id)===id))throw new Error("HELP chat is unavailable.");
    state.selectedId=id;stopCloudMessageSubscription();beginCloudGroupMessageSubscription(id);return id;
  }
  const remote=await startDirectConversation(String(direct||""));
  mergeCloudConversation(remote);
  const id=String(remote.id);
  state.selectedId=id;stopCloudGroupMessageSubscription();beginCloudMessageSubscription(id,{force:true});persistSoon();
  return id;
}
/* A conversation is on screen in the chat view or on a big HELP screen. */
function conversationOnScreen(id){return(state.route==="chat"||state.route==="help"||state.route==="helpAlert")&&String(state.selectedId)===String(id);}
function helpCardsForAlert(senderUid,alertId,helperUids=[]){
  const rooms=state.conversations.filter(row=>(row.cloud&&String(row.peerUid||"")===String(senderUid))||(row.cloudGroup&&String(row.ownerUid||"")===String(senderUid)&&String(row.name||"").startsWith(HELP_GROUP_PREFIX)));
  return rooms.flatMap(c=>(state.messages[c.id]||[]).map(m=>!m.mine?parseHelpCard(m.text):null)).filter(card=>card&&card.alertId===alertId);
}
const helpOwner=createHelpOwner({app,render,navigate:route=>{state.route=route;render();},shellTop,isUnlocked:()=>state.unlocked,
  notify:{status:()=>firebaseUser?.uid?thisDeviceNotificationState(firebaseUser.uid):Promise.resolve(null),
    turnOn:()=>firebaseUser?.uid?turnOnThisDeviceNotifications(firebaseUser.uid):Promise.resolve(false),openSettings:openNotificationSettings},
  chat:{sendDirect:sendHelpText,sendGroup:sendHelpGroupText,ensureGroup:ensureHelpGroup,findGroup:findHelpGroup,watch:watchHelpConversation,messages:id=>projectEditedMessages(state.messages[String(id)]||[]),retry:()=>flushQueuedAfterAuthoritativeReconcile({notifyUser:false})}});
/* ---- FIDUNIO voice calls (CALLS-PLAN.md, owner-approved 26 Dec 2026) ----
 * The calls part is shown only while the owner's "calls" switch is on (system/features). Answering runs in the
 * native call part (works with the app closed / phone locked); this app part registers the device and starts calls. */
const callUi=createCallUi({onEnded:ev=>{try{callOwner.nativeEnded(ev?.callId);}catch{}if(state.route==="chat")render({background:true});}});
async function androidPushToken(){try{const r=await globalThis.Capacitor?.Plugins?.FirebaseMessaging?.getToken?.();return String(r?.token||"");}catch{return "";}}
const callOwner=createCallOwner({
  getUid:()=>firebaseUser?.uid||"",
  getAccountPrivateKey:()=>{const id=getAccountE2EERuntimeIdentity();return id&&id.uid===firebaseUser?.uid?id.privateKey:null;},
  getInstallationId:()=>getOrCreateNotificationInstallationId(),
  getProject:()=>getFidunioFirebaseProject(),
  getRefreshToken:()=>getFirebaseRefreshToken(),
  getPublicKey:uid=>getCloudAccountE2EEPublicKey(uid),
  listCallKeys:uid=>listCloudCallKeys(uid),
  saveCallDevice:x=>saveCloudCallDevice(x),
  getIceServers:id=>getCloudCallIceServers(id),
  createCall:x=>createCloudCall(x),
  subscribeCall:(id,on,err)=>subscribeCloudCall(id,on,err),
  subscribeAnswers:(id,on,err)=>subscribeCloudCallAnswers(id,on,err),
  endCall:(id,why)=>endCloudCall(id,why),
  getAndroidPushToken:androidPushToken,
  adapter:callAdapter,
  log:(...a)=>console.info("FIDUNIO calls:",...a)
});
let callSyncTimer=null;
function scheduleCallSync(delayMs=1500){
  clearTimeout(callSyncTimer);
  callSyncTimer=setTimeout(()=>{
    if(!state.unlocked||!firebaseUser||!fidunioFeatures.calls||!callAdapter.callsAvailable())return;
    const peers=[...new Set(state.conversations.filter(c=>c?.cloud&&c.type!=="group"&&c.peerUid).map(c=>String(c.peerUid)))].map(uid=>({uid}));
    callOwner.syncDevice({peers}).catch(e=>console.info("FIDUNIO calls: device not registered yet",e?.message||e));
  },delayMs);
}
void callUi.start();
void callAdapter.onCallEvent("voipToken",()=>{callOwner.noteVoipToken();scheduleCallSync(500);});
async function startCallFromChat(c){
  if(!callAdapter.callsAvailable())return alert(CALL_TEXT.web);
  if(!fidunioFeatures.calls)return alert(CALL_TEXT.off);
  const btn=document.querySelector("#callBtn");if(btn)btn.disabled=true;
  try{
    const r=await callOwner.startCall({conversationId:String(c.id),peerUid:String(c.peerUid),peerName:String(c.name||"")});
    if(!r.ok)alert(r.message);
    else if(!callAdapter.nativeCallScreen())callUi.showOutgoing({callId:r.callId,peerName:c.name,conversationId:c.id});
  }catch(e){alert(CALL_TEXT.failed);}
  finally{if(btn)btn.disabled=false;}
}
/* The chat's call lines ("Missed call", "Call, 5 min"), merged into the messages by time. */
const callLinesByConversation=new Map();
let callLinesWatch={id:"",stop:()=>{}};
function watchCallLines(c){
  const id=c&&c.cloud&&c.type!=="group"&&fidunioFeatures.calls?String(c.id):"";
  if(callLinesWatch.id===id)return;
  try{callLinesWatch.stop();}catch{}
  callLinesWatch={id,stop:()=>{}};
  if(!id)return;
  callLinesWatch.stop=subscribeCloudConversationCalls(id,rows=>{callLinesByConversation.set(id,rows);if(state.route==="chat"&&String(state.selectedId)===id)render({background:true});},()=>{});
}
function callTimeMs(x){const t=x?.createdAt;return typeof t?.toMillis==="function"?t.toMillis():(t instanceof Date?t.getTime():(typeof t==="number"?t:0));}
function mergeCallLines(list,c){
  const calls=(callLinesByConversation.get(String(c?.id))||[]).filter(x=>callTimeMs(x)>0);
  if(!calls.length)return list;
  const out=[...list];
  for(const call of calls.sort((a,b)=>callTimeMs(a)-callTimeMs(b))){
    const t=callTimeMs(call);
    const line={id:"call-"+call.id,callLine:callLine(call,firebaseUser?.uid),createdAt:new Date(t)};
    const at=out.findIndex(m=>{const mt=m?.createdAt instanceof Date?m.createdAt.getTime():(typeof m?.createdAt?.toMillis==="function"?m.createdAt.toMillis():0);return mt>t;});
    if(at<0)out.push(line);else out.splice(at,0,line);
  }
  return out;
}

/*
 * Start-up serialization (owner guideline, 25 Nov 2026): every sign-in / sign-out report from Firebase is
 * handled in ONE place, one report at a time, and each step is started once and waited for before the next.
 * Before 1.1.83 the jobs were also started from a second place right after Firebase started, so every
 * start-up started them twice (a race: HELP lost its contacts, the blocked list could empty for a moment).
 * A step that fails is logged and the next step still runs. A step that needs the network is waited for at
 * most STARTUP_STEP_WAIT_MS so an offline start-up never hangs; it then finishes on its own, guarded.
 */
const STARTUP_STEP_WAIT_MS=30000;
let authReportQueue=Promise.resolve();
let authReportGeneration=0;
async function startupStep(name,run){
  let timer=null;
  /* Diagnostic record of each step started (names only), so tests can prove each starts exactly once. */
  try{(globalThis.FIDUNIO_STARTUP_STEPS||(globalThis.FIDUNIO_STARTUP_STEPS=[])).push(name);console.info("FIDUNIO start-up step: "+name);}catch{}
  try{
    await Promise.race([
      Promise.resolve().then(run),
      new Promise(resolve=>{timer=setTimeout(()=>{console.warn(`FIDUNIO start-up: "${name}" is still running after ${STARTUP_STEP_WAIT_MS/1000} s; continuing, it finishes on its own`);resolve();},STARTUP_STEP_WAIT_MS);})
    ]);
  }catch(err){console.warn(`FIDUNIO start-up: "${name}" failed`,err);}
  finally{clearTimeout(timer);}
}
async function handleSignedIn(user,generation){
  const still=()=>generation===authReportGeneration&&firebaseUser?.uid===user.uid;
  /* Fast local steps first, so messages show even when the network is slow. */
  await startupStep("notification upkeep",()=>startNotificationRegistrationMaintenance(user.uid));
  if(!still())return;
  await startupStep("web notification lease",()=>renewWebNotificationLease(user.uid));
  if(!still())return;
  await startupStep("conversations",()=>beginCloudConversationSubscription());
  if(!still())return;
  await startupStep("blocked users",()=>beginBlockedUsersSubscription());
  if(!still())return;
  await startupStep("groups",()=>beginCloudGroupSubscription());
  if(!still())return;
  await startupStep("HELP",()=>helpOwner.start(user.uid));
  if(!still())return;
  await startupStep("activation",()=>requestAppActivation("firebase-auth-ready"));
  if(!still())return;
  /* Network steps last: each one waited for in turn. */
  if(getAccountE2EELifecycleState().manager.state!=="READY")await startupStep("account E2EE identity lookup",()=>bindAuthenticatedAccountE2EE(user.uid));
  if(!still())return;
  await startupStep("publish E2EE key",()=>publishMyE2EEKey());
  if(!still())return;
  await startupStep("features",()=>loadFidunioFeaturesSerial(user.uid));
}
async function handleSignedOut(){
  helpOwner.stop();
  try{callLinesWatch.stop();}catch{}callLinesWatch={id:"",stop:()=>{}};callLinesByConversation.clear();
  await presenceOwner.stop().catch(()=>{});
  fidunioFeatures={...FEATURES_OFF};peerProfiles={};presenceShownKey="";
  stopNotificationRegistrationMaintenance();
  composerStateByConversation.clear();
  optimisticOutgoingProjection.reset();
  bulkMessageDeleteProjection.reset();
  attachmentReceiveService.releaseAll();
  for(const url of localAttachmentPreviewUrls)URL.revokeObjectURL(url);
  localAttachmentPreviewUrls.clear();
  attachmentRuntime.clear();
  resetGroupAppIntegrationForSignOut();
  cloudGroupMessageConversationId=null;
  resetAccountE2EEForSignOut();
  if(cloudConversationUnsub){cloudConversationUnsub();cloudConversationUnsub=null;}
  stopBlockedUsersSubscription();
  stopPeerDisplayNameSubscription();
  if(cloudGroupUnsub){cloudGroupUnsub();cloudGroupUnsub=null;}
  stopCloudMessageSubscription();
  await startupStep("activation",()=>requestAppActivation("firebase-auth-signed-out"));
}
function onFirebaseAuthReport(user){
  const generation=++authReportGeneration;
  firebaseUser=user;
  firebaseReady=true;
  authReportQueue=authReportQueue.then(()=>user?handleSignedIn(user,generation):handleSignedOut())
    .catch(err=>console.warn("FIDUNIO start-up failed",err));
  return authReportQueue;
}
async function initializeFirebaseLayer(){
  if(!isFirebaseConfigured()) return;
  try{
    /* The ONE start-up place: Firebase always reports the current user to a new listener. */
    await initFirebase(onFirebaseAuthReport);
    firebaseReady=true;
    firebaseUser=getFirebaseUser();
  }catch(err){
    firebaseError=plainSendProblem(err);
  }
}

async function initApp(){
  /*
   * Local-first boot:
   * 1) restore durable app state
   * 2) restore encrypted cloud history
   * 3) reconstruct any queued outbound messages
   * 4) render immediately
   * 5) only then initialize Firebase as a synchronization layer
   *
   * Firebase being offline, slow, uncached, or temporarily empty must never
   * prevent already-downloaded local messages from being shown.
   */
  await recoverInterruptedVaultImport();
  await loadPersistedState();
  await loadCloudHistory();
  await restoreOutboxIntoState();

  hydrated=true;
  state.online=navigator.onLine;
  if(consumeSuccessfulAuthBypass()) state.unlocked=true;
  installInactivityMonitor({isUnlocked:()=>state.unlocked&&!attachmentPickerActive,onLock:reason=>lockLocalApp(reason)});
  installBackGesture({handleBack:handleAndroidBack});
  /* Links in messages ask first; FIDUNIO's own HELP map link opens straight away. */
  document.addEventListener("click",e=>{
    const a=e.target.closest?.("a.msg-link");
    if(!a||a.dataset.confirmed==="1"||a.classList.contains("help-card-map"))return;
    const href=a.getAttribute("href")||"";if(!/^https?:\/\//i.test(href))return;
    e.preventDefault();state.modal={type:"openLink",href};render();
  },true);
  if(state.unlocked) noteLocalUnlock();
  void requestAppActivation("initial-hydration");

  initializeFirebaseLayer();
}

function esc(s=""){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function initials(name){ return name.split(" ").slice(0,2).map(x=>x[0]).join("").toUpperCase(); }

function icon2d(name,size=22){
  const common=`width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"`;
  const icons={
    settings:`<svg ${common}><rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" opacity=".12"/><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Zm0 2.1a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Z" fill="currentColor"/><path d="M12 4.6v2M12 17.4v2M4.6 12h2M17.4 12h2M6.7 6.7l1.4 1.4M15.9 15.9l1.4 1.4M17.3 6.7l-1.4 1.4M8.1 15.9l-1.4 1.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    info:`<svg ${common}><rect x="3" y="3" width="18" height="18" rx="6" fill="currentColor" opacity=".12"/><circle cx="12" cy="8" r="1.2" fill="currentColor"/><path d="M12 11v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    plus:`<svg ${common}><rect x="3" y="3" width="18" height="18" rx="6" fill="currentColor" opacity=".12"/><path d="M12 7v10M7 12h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    photo:`<svg ${common}><rect x="3" y="4" width="18" height="16" rx="4" fill="currentColor" opacity=".12"/><circle cx="9" cy="9" r="2" fill="currentColor"/><path d="m5.5 17 4.2-4.4 2.7 2.7 2.1-2.1 4 3.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    file:`<svg ${common}><path d="M7 3h7l4 4v14H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" fill="currentColor" opacity=".12"/><path d="M14 3v5h5M8 12h8M8 16h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    voice:`<svg ${common}><rect x="8" y="3" width="8" height="12" rx="4" fill="currentColor" opacity=".16"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    location:`<svg ${common}><path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z" fill="currentColor" opacity=".14"/><circle cx="12" cy="10" r="2.5" fill="currentColor"/></svg>`,
    contact:`<svg ${common}><rect x="4" y="3" width="16" height="18" rx="4" fill="currentColor" opacity=".12"/><circle cx="12" cy="9" r="3" fill="currentColor"/><path d="M7.5 17c.8-2.3 2.4-3.5 4.5-3.5s3.7 1.2 4.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    checklist:`<svg ${common}><rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor" opacity=".12"/><path d="m7.5 9.5 1.5 1.5 2.5-3M13.5 10h3M7.5 15.5 9 17l2.5-3M13.5 16h3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    schedule:`<svg ${common}><rect x="4" y="5" width="16" height="15" rx="4" fill="currentColor" opacity=".12"/><path d="M8 3v4M16 3v4M4 9h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="14" r="2.4" fill="currentColor"/></svg>`,
    saved:`<svg ${common}><path d="M7 3h10a2 2 0 0 1 2 2v16l-7-4-7 4V5a2 2 0 0 1 2-2Z" fill="currentColor" opacity=".14"/><path d="m12 7 1.2 2.4 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4L12 7Z" fill="currentColor"/></svg>`,
    chats:`<svg ${common}><path d="M5 5h14a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-8l-5 4v-4H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="currentColor" opacity=".18"/><path d="M7 10h10M7 13.5h7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    groups:`<svg ${common}><circle cx="9" cy="9" r="3" fill="currentColor"/><circle cx="16.5" cy="10" r="2.4" fill="currentColor" opacity=".72"/><path d="M3.5 19c.8-3.3 2.8-5 5.5-5s4.7 1.7 5.5 5" fill="currentColor" opacity=".18"/><path d="M13 18.5c.6-2.5 2-3.8 4.2-3.8 1.6 0 2.9.8 3.8 2.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    contacts:`<svg ${common}><circle cx="12" cy="8.5" r="3.5" fill="currentColor"/><path d="M5 20c1-4 3.3-6 7-6s6 2 7 6" fill="currentColor" opacity=".2"/></svg>`,
    back:`<svg ${common}><rect x="3" y="3" width="18" height="18" rx="6" fill="currentColor" opacity=".1"/><path d="m13.5 7-5 5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    phone:`<svg ${common}><rect x="3" y="3" width="18" height="18" rx="6" fill="currentColor" opacity=".12"/><path d="M8.6 5.5c.4-.3 1-.2 1.3.2l1.4 2.1c.3.4.2 1-.1 1.3l-.9.9a8.6 8.6 0 0 0 3.7 3.7l.9-.9c.3-.3.9-.4 1.3-.1l2.1 1.4c.4.3.5.9.2 1.3l-.9 1.2c-.5.7-1.4 1-2.2.7a13 13 0 0 1-7.7-7.7c-.3-.8 0-1.7.7-2.2l1.2-.9Z" fill="currentColor"/></svg>`,
    send:`<svg ${common}><path d="M4 5.5 20 12 4 18.5l2.4-5.2L14 12l-7.6-1.3L4 5.5Z" fill="currentColor" opacity=".18"/><path d="M5 6.5 19 12 5 17.5l1.9-4.2L14 12l-7.1-1.3L5 6.5Z" fill="currentColor"/></svg>`
  };
  return icons[name]||"";
}
function toolButton(icon,label){
  return `<button class="tool"><span class="tool-icon">${icon2d(icon,24)}</span><span>${esc(label)}</span></button>`;
}

function nowTime(){ return new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}); }
function currentConversation(){ return state.conversations.find(x=>String(x.id)===String(state.selectedId)); }
function isGroup(c=currentConversation()){ return c?.type==="group"; }

function shellTop(title,left=`<span class="topbar-spacer"></span>`,right=`<span class="topbar-spacer"></span>`){
  return `<header class="topbar">${left}<h1>${esc(title)}</h1>${right}</header>`;
}
function mainSignOutMarkup(){
  return '<button class="secondary" id="fidunioMainSignOutBtn" type="button" aria-label="Sign Out" style="width:auto;margin:0 6px;padding:8px 12px">Sign Out</button>';
}
/* Cancel on the protected-account PIN box just closes it: no extra pop-up. */
function signOutWasCancelled(err){return err?.message==="Sign Out needs this account's PIN.";}
async function signOutWithNotificationCleanup(){if(!(await helpOwner.allowSignOut()))throw new Error("Sign Out needs this account's PIN.");const user=getFirebaseUser();if(user?.uid)await removeNotificationRegistrationForSignOut(user.uid);await helpOwner.leaveReach();/* Calls: a signed-out device never rings — remove its registration, call key and saved sign-in. */try{await deleteCloudCallDevice(getOrCreateNotificationInstallationId());}catch{}await callAdapter.signOutCalls();await signOutFidunio();}
function bindMainSignOut(){
  const btn=document.querySelector("#fidunioMainSignOutBtn");
  if(!btn)return;
  btn.onclick=async()=>{
    btn.disabled=true;btn.textContent="Signing Out…";
    try{await signOutWithNotificationCleanup();location.reload();}
    catch(err){btn.disabled=false;btn.textContent="Sign Out";if(!signOutWasCancelled(err))alert(err?.message||String(err));}
  };
}

function applyAppearance(){
  const root=document.documentElement;
  root.classList.remove("text-a","text-aplus","text-aplusplus");
  const textSize=state.settings.textSize || "normal";
  root.classList.add(textSize==="large" ? "text-aplus" : textSize==="xlarge" ? "text-aplusplus" : "text-a");
  const prefersDark=window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effective=state.settings.appearance==="auto" ? (prefersDark?"dark":"light") : state.settings.appearance;
  root.dataset.theme=effective;
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute("content", effective==="dark" ? "#182127" : "#ffffff");
}

function isWideLayout(){
  return window.matchMedia && window.matchMedia("(min-width: 700px)").matches;
}
function renderConversationSidebar(active="messages"){
  return `
    <aside class="tablet-sidebar">
      <div class="tablet-brand-row">
        <div class="tablet-brand-primary">
          <div class="tablet-brand-copy">
            <div class="tablet-brand-name">FIDUNIO</div>
            <div class="tablet-brand-sub">Private Messaging</div>
          </div>
          <div class="tablet-brand-actions">
            <button class="icon-btn icon-2d" id="tabletSettingsBtn" aria-label="Settings">${icon2d("settings",23)}</button>
            <button class="icon-btn icon-2d" id="tabletNewBtn" aria-label="New conversation">${icon2d("plus",23)}</button>
          </div>
        </div>
        <div class="tablet-account-row">${mainSignOutMarkup()}</div>
      </div>
      <div class="tablet-search-wrap">
        <input class="search" id="tabletSearchBox" placeholder="Search conversations" />
        <button class="conversation-view-toggle" id="tabletArchivedViewBtn">${state.archivedView?"Back to Messages":`Archived (${Object.keys(state.archivedConversations).length})`}</button>
      </div>
      ${helpOwner.bannerMarkup()}
      <div class="tablet-conversation-list" id="tabletConversationList"></div>
      <div class="help-bar-slot" id="helpBarSlot">${helpOwner.fabMarkup()}</div>
      <nav class="tablet-bottom-nav" aria-label="FIDUNIO sections">
        <button class="tablet-nav-item ${active==="messages"?"active":""}" id="tabletMessagesNav">${icon2d("chats",22)}<span>Messages</span></button>
        <button class="tablet-nav-item ${active==="groups"?"active":""}" id="tabletGroupsNav">${icon2d("groups",22)}<span>Groups</span></button>
        <button class="tablet-nav-item" id="tabletContactsNav">${icon2d("contacts",22)}<span>Contacts</span></button>
        <button class="tablet-nav-item" id="tabletSettingsNav">${icon2d("settings",22)}<span>Settings</span></button>
      </nav>
    </aside>`;
}
function bindTabletNavigation(){
  helpOwner.bindShared();
  document.querySelector("#tabletMessagesNav")?.addEventListener("click",()=>{state.route="messages";render();});
  document.querySelector("#tabletGroupsNav")?.addEventListener("click",()=>{state.route="groups";render();});
  document.querySelector("#tabletContactsNav")?.addEventListener("click",()=>{state.route="newConversation";render();});
  document.querySelector("#tabletSettingsNav")?.addEventListener("click",()=>{state.route="settings";render();});
}
function drawTabletConversationList(term=""){
  const list=document.querySelector("#tabletConversationList");
  if(!list) return;
  list.innerHTML=listedConversations()
    .filter(c=>c.name.toLowerCase().includes(term.toLowerCase())||c.preview.toLowerCase().includes(term.toLowerCase()))
    .map(c=>`
      <div class="tablet-conversation-shell">
        <button class="tablet-conversation conversation-open ${String(c.id)===String(state.selectedId)?"active":""}" data-id="${esc(c.id)}">
          <div class="avatar ${c.type==="group"?"group-avatar":""}">${avatarInner(c,c.name)}</div>
          <div class="tablet-conversation-main">
            <div class="tablet-row-top"><span class="name">${esc(c.name)}</span><span class="meta">${esc(c.time)}</span></div>
            <div class="preview">${c.type==="group"?"Group • ":""}${esc(c.preview)}</div>
          </div>
        </button>
        <button class="conversation-menu" data-conversation-actions="${esc(c.id)}" aria-label="Conversation actions for ${esc(c.name)}">•••</button>
      </div>`).join("");
  list.querySelectorAll(".conversation-open").forEach(btn=>btn.onclick=()=>{
    const raw=btn.dataset.id;
    state.selectedId=/^\d+$/.test(raw)?Number(raw):raw;
    state.route="chat";
    const chosen=state.conversations.find(x=>String(x.id)===String(state.selectedId));
    if(chosen) chosen.unread=0;
    if(chosen?.cloudGroup){stopCloudMessageSubscription();beginCloudGroupMessageSubscription(chosen.id);}
    else if(chosen?.cloud){stopCloudGroupMessageSubscription();beginCloudMessageSubscription(chosen.id,{force:true});}
    else{stopCloudGroupMessageSubscription();stopCloudMessageSubscription();}
    render();
  });
  bindConversationActionButtons(list);
  const archivedToggle=document.querySelector("#tabletArchivedViewBtn");if(archivedToggle)archivedToggle.onclick=()=>{state.archivedView=!state.archivedView;state.selectedId=null;state.route="messages";render();};
}

function captureComposerStateFromDom(){
  const box=document.querySelector("#messageBox[data-conversation-id]");
  if(!box)return null;
  const conversationId=String(box.dataset.conversationId||"");
  if(!conversationId)return null;
  const prior=composerStateByConversation.get(conversationId)||{};
  const snapshot={
    ...prior,
    draft:box.value,
    focused:document.activeElement===box,
    selectionStart:Number.isInteger(box.selectionStart)?box.selectionStart:box.value.length,
    selectionEnd:Number.isInteger(box.selectionEnd)?box.selectionEnd:box.value.length,
    height:box.style.height||""
  };
  composerStateByConversation.set(conversationId,snapshot);
  return snapshot;
}
function restoreComposerState(conversationId){
  const key=String(conversationId),snapshot=composerStateByConversation.get(key);
  const box=document.querySelector("#messageBox[data-conversation-id]");
  if(!box||String(box.dataset.conversationId)!==key)return;
  if(snapshot){
    box.value=snapshot.draft||"";
    box.style.height="46px";
    box.style.height=Math.min(box.scrollHeight,120)+"px";
    if(snapshot.focused){
      box.focus({preventScroll:true});
      try{box.setSelectionRange(snapshot.selectionStart,snapshot.selectionEnd);}catch{}
    }
  }
}
function captureChatViewportFromDom(){
  const box=document.querySelector("#messageBox[data-conversation-id]"),chat=document.querySelector("#chatArea");
  const conversationId=String(box?.dataset.conversationId||"");
  if(!conversationId||!chat)return null;
  return{conversationId,wide:isWideLayout(),chatScrollTop:chat.scrollTop,chatNearBottom:chat.scrollHeight-chat.clientHeight-chat.scrollTop<64,windowScrollY:window.scrollY||0,windowNearBottom:document.documentElement.scrollHeight-window.innerHeight-(window.scrollY||0)<64};
}
function scrollChatToLatest(){
  const chat=document.querySelector("#chatArea");
  if(isWideLayout()&&chat)chat.scrollTop=chat.scrollHeight;
  else syncPhoneChatComposerInset({scrollBottom:true});
}
function restoreChatViewport(conversationId,snapshot){
  if(snapshot?.latest===true)return scrollChatToLatest();
  if(!snapshot||String(snapshot.conversationId)!==String(conversationId))return scrollChatToLatest();
  const chat=document.querySelector("#chatArea");
  if(snapshot.wide&&isWideLayout()&&chat)chat.scrollTop=snapshot.chatNearBottom?chat.scrollHeight:snapshot.chatScrollTop;
  else if(!snapshot.wide&&!isWideLayout())snapshot.windowNearBottom?syncPhoneChatComposerInset({scrollBottom:true}):window.scrollTo(0,snapshot.windowScrollY);
  else scrollChatToLatest();
}
function latestChatViewport(conversationId){return{conversationId:String(conversationId),latest:true};}
function scheduleChatViewportRestore(conversationId,viewport,generation){
  requestAnimationFrame(()=>{
    if(generation!==chatRenderGeneration)return;
    const box=document.querySelector("#messageBox[data-conversation-id]");
    if(String(box?.dataset.conversationId||"")!==String(conversationId))return;
    restoreComposerState(conversationId);
    restoreChatViewport(conversationId,viewport);
    if(pendingChatViewport===viewport)pendingChatViewport=null;
  });
}
function bindChatMessageProjectionActions(){
  bindPendingMessageActions();
  // The chat projection owner also owns reaction attribution controls.
  document.querySelectorAll(".message-reaction-chip[data-reaction]").forEach(button=>button.onclick=event=>{
    event.preventDefault();event.stopPropagation();
    const conversationId=button.dataset.conversationId,messageId=button.dataset.messageId;
    const c=state.conversations.find(row=>String(row.id)===String(conversationId));
    const message=(state.messages[conversationId]||[]).find(row=>String(row.id)===String(messageId));
    if(!c?.cloudGroup||!message||!MESSAGE_REACTION_CHOICES.includes(button.dataset.reaction))return;
    state.modal={type:"reactionDetails",conversationId,messageId,reaction:button.dataset.reaction};
    render();
  });
  document.querySelectorAll(".attachment-media-open").forEach(button=>button.onclick=event=>{
    event.preventDefault();event.stopPropagation();
    const conversationId=button.dataset.conversationId,messageId=button.dataset.messageId;
    const runtime=attachmentRuntime.get(attachmentRuntimeKey(conversationId,messageId));
    if(runtime?.status!=="ready"||!runtime.result?.url)return;
    state.modal={type:"attachmentMedia",conversationId,messageId};
    render();
  });
  document.querySelectorAll(".attachment-retry").forEach(btn=>btn.onclick=event=>{
    event.preventDefault();event.stopPropagation();
    const message=(state.messages[btn.dataset.conversationId]||[]).find(row=>String(row.id)===String(btn.dataset.messageId));
    const descriptor=parseAttachmentDescriptor(message?.text);
    if(message&&descriptor)loadAttachment(btn.dataset.conversationId,message,descriptor,{retry:true});
    render();
  });
}
function patchActiveChatProjection(generation){
  if(!state.unlocked||state.route!=="chat")return false;
  const c=currentConversation(),chat=document.querySelector("#chatArea"),status=document.querySelector("#chatStatusRegion");
  const box=document.querySelector("#messageBox[data-conversation-id]");
  if(!c||!chat||!status||!box||String(box.dataset.conversationId)!==String(c.id))return false;
  captureComposerStateFromDom();
  const retained=String(pendingChatViewport?.conversationId||"")===String(c.id)?pendingChatViewport:null;
  const viewport=retained||captureChatViewportFromDom()||latestChatViewport(c.id);
  pendingChatViewport=viewport;
  chat.innerHTML=renderConversationMessages(state.messages[c.id]||[],c);
  status.innerHTML=chatStatusMarkup(c);
  const title=document.querySelector("#activeChatName");if(title)title.textContent=c.name;
  if(isWideLayout())drawTabletConversationList(document.querySelector("#tabletSearchBox")?.value||"");
  bindChatMessageProjectionActions();
  scheduleChatViewportRestore(c.id,viewport,generation);
  return true;
}
function render({background=false,entry=false}={}){
  // This function is the sole UI projection owner. Async subsystems may ask
  // for a background projection, but cannot replace an active composer.
  // Live cloud callbacks may arrive while the local lock screen is open.
  // Keep the mounted PIN slots and their focus/value intact during those renders.
  const generation=++chatRenderGeneration;
  const unlockPinAlreadyMounted=!state.unlocked&&!!document.querySelector("#localUnlockPin .pin-code");
  persistSoon();
  /* A background redraw on the iPad two-panel layout patches only the open chat and the list; the HELP bar sits
   * outside both, so it is redrawn here too (proven cause of the missing HELP bar after restart/unlock, 26 Nov). */
  if(background&&patchActiveChatProjection(generation)){helpOwner.refreshBar();return;}
  /* Settings is one page with one owner (owner rule, 26 Nov): a background job never throws it away and restarts
   * every part's loading (that made Settings "take forever" right after a restart). Only the HELP card is refreshed,
   * and not while HELP contacts are being chosen. A tap in Settings still redraws it as before. */
  if(background&&state.unlocked&&state.route==="settings"&&document.querySelector("#fidunioSettingsShell")){helpOwner.refreshSettingsCard(document.querySelector("#helpSettingsHost"));return;}
  /* On a big HELP screen a background redraw patches only what changed (the conversation), keeping the typing. */
  if(background&&state.unlocked&&(state.route==="help"||state.route==="helpAlert")){document.body.dataset.route=state.route;helpOwner.backgroundRefresh(helpCardsForAlert);return;}
  if(state.route==="chat"){
    const captured=entry?null:captureChatViewportFromDom();
    pendingChatViewport=captured&&String(captured.conversationId)===String(state.selectedId)
      ?captured
      :latestChatViewport(state.selectedId);
  }else pendingChatViewport=null;
  captureComposerStateFromDom();
  document.querySelectorAll(".modal-backdrop").forEach(el=>el.remove());
  applyAppearance();
  document.body.dataset.route=state.unlocked ? (state.route||"") : "unlock";
  if(!state.unlocked){
    if(unlockPinAlreadyMounted)return;
    return renderUnlock();
  }
  const routes={
    messages:renderMessages, groups:renderGroups, chat:renderChat, settings:renderSettings,
    newConversation:renderNewConversation, newGroup:renderNewGroup,
    groupName:renderGroupName, groupInfo:renderGroupInfo,
    help:()=>helpOwner.renderHelp(), helpAlert:()=>helpOwner.renderHelpAlert(helpCardsForAlert)
  };
  (routes[state.route]||renderMessages)();
  if(state.modal) renderModal();
}

function renderUnlock(){
  const security=getLocalSecurityStatus();
  if(!security.available){
    app.innerHTML=`
      <main class="app-shell unlock">
        <section class="unlock-card">
          <div class="unlock-brand"><img class="brand-logo" src="fidunio-logo.png" alt="Fidunio logo"></div>
          <h1>FIDUNIO remains locked</h1>
          <p class="warning-note">Your local PIN storage could not be read. Your PIN has not been reset. Close FIDUNIO completely, then open it again.</p>
          <div class="small-note">${esc(security.error||"Local PIN storage is unavailable.")}</div>
        </section>
      </main>`;
    return;
  }
  if(!security.hasPin){
    app.innerHTML=`
      <main class="app-shell unlock">
        <section class="unlock-card">
          <div class="unlock-brand"><img class="brand-logo" src="fidunio-logo.png" alt="Fidunio logo"></div>
          <h1>FIDUNIO is locked</h1>
          <p>This device's PIN record is missing. Unlock with your password and PIN.</p>
          <button class="primary" id="continueBtn">Unlock</button>
          <div class="small-note">FIDUNIO ${esc(FIDUNIO_VERSION)}</div>
        </section>
      </main>`;
    /* Never open without a PIN (2026-11-25): start again through the password + PIN unlock. */
    document.querySelector("#continueBtn").onclick=()=>location.reload();
    return;
  }
  const showPinFallback=!security.hasBiometric||unlockPinFallbackVisible;
  app.innerHTML=`
    <main class="app-shell unlock">
      <section class="unlock-card">
        <div class="unlock-brand"><img class="brand-logo" src="fidunio-logo.png" alt="Fidunio logo"></div>
        <h1>Unlock FIDUNIO</h1>
        ${security.hasBiometric?'<button class="primary" id="deviceUnlockBtn">Unlock with Face ID or Biometric</button>':""}
        ${security.hasBiometric&&!showPinFallback?'<button class="secondary" id="showPinFallbackBtn" style="margin-top:10px">Use PIN instead</button>':""}
        ${showPinFallback?'<label class="form-label" id="localUnlockPinLabel">FIDUNIO PIN</label><div id="localUnlockPin"></div><button class="primary" id="localPinUnlockBtn" style="margin-top:12px">Unlock with PIN</button>':""}
        <p class="warning-note" id="localUnlockNote" role="alert" ${unlockError?"":"hidden"}>${esc(unlockError)}</p>
        <div class="small-note">FIDUNIO ${esc(FIDUNIO_VERSION)} • Local unlock keeps your Firebase session signed in.</div>
      </section>
    </main>`;
  const showPinButton=document.querySelector("#showPinFallbackBtn");
  if(showPinButton)showPinButton.onclick=()=>{unlockPinFallbackVisible=true;unlockError="";render();};
  const pinButton=document.querySelector("#localPinUnlockBtn");
  let pinInput=null;
  let pinVerificationPending=false;
  if(pinButton){
    const showPinError=message=>{
      unlockError=String(message||"PIN check did not finish. Please try again.");
      const note=document.querySelector("#localUnlockNote");
      if(note){note.textContent=unlockError;note.hidden=false;}
      pinVerificationPending=false;
      pinButton.disabled=false;pinButton.textContent="Unlock with PIN";
      pinInput.setDisabled(false);pinInput.clear();pinInput.focus();
    };
    const tryPin=async()=>{
      if(pinVerificationPending)return;
      const pin=pinInput.value();
      if(!/^\d{6}$/.test(pin)){showPinError("Enter your six-digit FIDUNIO PIN.");return;}
      pinVerificationPending=true;
      pinButton.disabled=true;pinInput.setDisabled(true);pinButton.textContent="Checking…";
      try{
        if(await awaitBoundedLocalPinVerification(verifyLocalPin(pin))){unlockLocalApp();return;}
        showPinError("Incorrect PIN.");return;
      }catch(err){
        console.warn("Local PIN verification did not complete",err);
        showPinError(err?.message||"PIN check did not finish. Please try again.");return;
      }
    };
    pinInput=mountSixDigitPinInput(document.querySelector("#localUnlockPin"),{onComplete:tryPin});
    pinButton.onclick=tryPin;
  }
  const deviceButton=document.querySelector("#deviceUnlockBtn");
  if(deviceButton)deviceButton.onclick=async()=>{
    deviceButton.disabled=true;
    deviceButton.textContent="Waiting for Face ID or biometric…";
    try{
      if(await verifyBiometric()){unlockLocalApp();return;}
      unlockError="Face ID or biometric unlock was cancelled or unavailable. Use your PIN instead.";
    }catch(err){
      unlockError=err?.message||"Face ID or biometric unlock was unavailable. Use your PIN instead.";
    }
    unlockPinFallbackVisible=true;
    render();
  };
  if(pinInput)setTimeout(()=>pinInput.focus(),0);
}

function renderMessages(){
  if(isWideLayout()){
    const available=listedConversations();
    let chosen=available.find(c=>String(c.id)===String(state.selectedId));
    if(!chosen) chosen=available[0]||null;
    if(chosen){
      state.selectedId=chosen.id;
      state.route="chat";
      chosen.unread=0;
      if(chosen.cloud) beginCloudMessageSubscription(chosen.id,{force:true});
      else stopCloudMessageSubscription();
      return renderChat();
    }
    state.selectedId=null;
    stopCloudMessageSubscription();
    const syncPending=cloudConversationSyncPending||cloudGroupSyncPending;
    const emptyTitle=syncPending?"Loading conversations…":"No conversations yet";
    const emptyCopy=syncPending?"Connecting securely to Firebase.":firebaseError?`Conversation synchronization failed: ${esc(firebaseError)}`:"Start a private conversation with another FIDUNIO user.";
    app.innerHTML=`<main class="app-shell tablet-shell">${renderConversationSidebar()}<section class="tablet-chat-pane"><div class="content"><div class="card" style="text-align:center;margin-top:24px"><h2>${emptyTitle}</h2><p class="small-note">${emptyCopy}</p>${syncPending?"":'<button class="primary" id="emptyNewBtn">New Message</button>'}</div></div></section></main>`;
    drawTabletConversationList();
    const tSearch=document.querySelector("#tabletSearchBox");
    if(tSearch)tSearch.oninput=e=>drawTabletConversationList(e.target.value);
    document.querySelector("#tabletSettingsBtn")?.addEventListener("click",()=>{state.route="settings";render()});
    document.querySelector("#tabletNewBtn")?.addEventListener("click",()=>{state.route="newConversation";render()});
    document.querySelector("#tabletContactsNav")?.addEventListener("click",()=>{state.route="newConversation";render()});
    document.querySelector("#tabletSettingsNav")?.addEventListener("click",()=>{state.route="settings";render()});
    bindTabletNavigation();
    document.querySelector("#emptyNewBtn")?.addEventListener("click",()=>{state.route="newConversation";render()});
    bindMainSignOut();
    return;
  }

  app.innerHTML=`
    <main class="app-shell">
      ${shellTop("Messages",undefined,'<button class="icon-btn icon-2d" id="settingsBtn" aria-label="Settings">'+icon2d("settings",23)+'</button>'+mainSignOutMarkup())}
      <section class="content">
        <input class="search" id="searchBox" placeholder="Search conversations" />
        ${helpOwner.bannerMarkup()}
        <button class="conversation-view-toggle" id="archivedViewBtn">${state.archivedView?"Back to Messages":`Archived (${Object.keys(state.archivedConversations).length})`}</button>
        <div class="conversation-list" id="conversationList"></div>
      </section>
      <div class="help-bar-slot" id="helpBarSlot">${helpOwner.fabMarkup()}</div>
      <button class="fab icon-2d" id="newBtn" aria-label="New conversation">${icon2d("plus",26)}</button>
    </main>`;
  helpOwner.bindShared();
  document.querySelector("#settingsBtn").onclick=()=>{state.route="settings";render()};
  document.querySelector("#newBtn").onclick=()=>{state.route="newConversation";render()};
  bindMainSignOut();
  document.querySelector("#archivedViewBtn").onclick=()=>{state.archivedView=!state.archivedView;state.selectedId=null;render();};
  const list=document.querySelector("#conversationList");
  const draw=(term="")=>{
    const rows=listedConversations().filter(c=>(c.name||"").toLowerCase().includes(term.toLowerCase())||(c.preview||"").toLowerCase().includes(term.toLowerCase()));
    list.innerHTML=rows.length?rows.map(c=>`
        <div class="conversation-row-shell">
          <button class="conversation conversation-open" data-id="${esc(c.id)}">
            <div class="avatar ${c.type==="group"?"group-avatar":""}">${avatarInner(c,c.name||"FIDUNIO")}</div>
            <div>
              <div class="name">${esc(c.name||"FIDUNIO contact")}</div>
              <div class="preview">${c.type==="group"?"Group • ":""}${esc(c.preview||"")}</div>
            </div>
            <div class="meta">${esc(c.time||"")}${c.unread?`<div class="badge">${c.unread}</div>`:""}</div>
          </button>
          <button class="conversation-menu" data-conversation-actions="${esc(c.id)}" aria-label="Conversation actions for ${esc(c.name||"FIDUNIO contact")}">•••</button>
        </div>`).join(""):`<div class="card" style="text-align:center"><h2>${term?"No matching conversations":state.archivedView?"No archived conversations":"No conversations yet"}</h2><p class="small-note">${term?"Try another search.":state.archivedView?"Archived conversations will appear here.":"Start a private conversation with another FIDUNIO user."}</p></div>`;
    list.querySelectorAll(".conversation-open").forEach(btn=>btn.onclick=()=>{
      const raw=btn.dataset.id;
      state.selectedId=/^\d+$/.test(raw)?Number(raw):raw;
      state.route="chat";
      const chosen=state.conversations.find(x=>String(x.id)===String(state.selectedId));
      if(chosen)chosen.unread=0;
      if(chosen?.cloudGroup){stopCloudMessageSubscription();beginCloudGroupMessageSubscription(chosen.id);}
      else if(chosen?.cloud){stopCloudGroupMessageSubscription();beginCloudMessageSubscription(chosen.id,{force:true});}
      else{stopCloudGroupMessageSubscription();stopCloudMessageSubscription();}
      render();
    });
    bindConversationActionButtons(list);
  };
  draw();
  document.querySelector("#searchBox").oninput=e=>draw(e.target.value);
}

function bindConversationActionButtons(host=document){
  host.querySelectorAll("[data-conversation-actions]").forEach(button=>button.onclick=event=>{
    event.preventDefault();event.stopPropagation();
    const conversation=state.conversations.find(c=>String(c.id)===String(button.dataset.conversationActions));
    if(!conversation)return;
    state.modal={type:"conversationActions",conversationId:conversation.id};render();
  });
}

function renderGroups(){
  const groups=state.conversations.filter(c=>c.type==="group"||c.cloudGroup);
  const rows=groups.length?groups.map(c=>`<button class="conversation group-list-row" data-id="${esc(c.id)}"><div class="avatar group-avatar">${initials(c.name||"Group")}</div><div><div class="name">${esc(c.name||"FIDUNIO Group")}</div><div class="preview">${esc(c.preview||"No messages yet")}</div></div><div class="meta">${esc(c.time||"")}</div></button>`).join(""):'<div class="card" style="text-align:center"><h2>No groups yet</h2><p class="small-note">Create a group and choose its members.</p></div>';
  const content=`<header class="topbar"><span class="topbar-spacer"></span><h1>Groups</h1><button class="icon-btn icon-2d" id="newGroupFromList" aria-label="New Group">${icon2d("plus",23)}</button></header><section class="content"><div class="conversation-list">${rows}</div><button class="primary" id="newGroupButton">New Group</button></section>`;
  app.innerHTML=isWideLayout()?`<main class="app-shell tablet-shell">${renderConversationSidebar("groups")}<section class="tablet-chat-pane">${content}</section></main>`:`<main class="app-shell">${content}</main>`;
  const start=()=>{state.newGroupMembers=[];state.newGroupName="";state.route="newGroup";render();};
  document.querySelector("#newGroupButton").onclick=start;
  document.querySelector("#newGroupFromList").onclick=start;
  document.querySelectorAll(".group-list-row").forEach(btn=>btn.onclick=()=>{state.selectedId=btn.dataset.id;state.route="chat";beginCloudGroupMessageSubscription(state.selectedId);render();});
  if(isWideLayout()){drawTabletConversationList();bindTabletNavigation();bindMainSignOut();}
}

function renderNewConversation(){
  const cloudEnabled=isFirebaseConfigured() && firebaseUser;
  app.innerHTML=`
    <main class="app-shell">
      ${shellTop("New Message",'<button class="back-btn" id="backBtn">‹</button>')}
      <section class="content">
        <div class="action-sheet">
          <button class="big-choice" id="newGroupBtn"><span class="choice-icon">👥</span><span><strong>New Group</strong><span>Create a group and choose its members</span></span></button>
        </div>
        <div class="card">
          <h2>Choose a Person</h2>
          <div id="fidunioRecipientPickerHost"></div>
          ${cloudEnabled?`<p class="small-note">Select a FIDUNIO user by display name.</p><label class="form-label" for="peerUid">Recipient FIDUNIO ID</label><input class="text-input" id="peerUid" autocomplete="off" placeholder="Recipient UID" /><button class="primary" id="cloudDirectBtn">Start Conversation</button><p class="warning-note">Private one-to-one messages are end-to-end encrypted.</p>`:`<p class="small-note">Sign in to FIDUNIO before starting a conversation.</p>`}
        </div>
      </section>
    </main>`;
  document.querySelector("#backBtn").onclick=()=>{stopCloudMessageSubscription();state.route="messages";render()};
  document.querySelector("#newGroupBtn").onclick=()=>{state.newGroupMembers=[];state.newGroupName="";state.route="newGroup";render()};
  const cloudBtn=document.querySelector("#cloudDirectBtn");
  if(cloudBtn)cloudBtn.onclick=async()=>{
    const peerUid=document.querySelector("#peerUid").value.trim();
    if(!peerUid)return alert("Choose a FIDUNIO user first.");
    if(peerUid===firebaseUser.uid)return alert("Choose another FIDUNIO user.");
    if(blockedUserIds.has(String(peerUid)))return alert("You blocked this user. Unblock them in Settings → Safety before starting a direct conversation.");
    cloudBtn.disabled=true;cloudBtn.textContent="Connecting…";
    try{
      const remote=await startDirectConversation(peerUid);
      mergeCloudConversation(remote);
      state.selectedId=remote.id;state.route="chat";
      beginCloudMessageSubscription(remote.id,{force:true});persistSoon();render();
    }catch(err){alert("Could not create the conversation: "+(err?.message||err));cloudBtn.disabled=false;cloudBtn.textContent="Start Conversation";}
  };
  if(cloudEnabled&&cloudBtn){
    mountNewMessageRecipientPicker({
      host:document.querySelector("#fidunioRecipientPickerHost"),
      uidInput:document.querySelector("#peerUid"),
      startButton:cloudBtn
    }).catch(err=>console.warn("New Message recipient picker unavailable",err));
  }
}

function renderNewGroup(){
  if(!firebaseUser){alert("Sign in to a FIDUNIO account before creating a real group.");state.route="newConversation";return render();}
  app.innerHTML=`<main class="app-shell">${shellTop("New Group",'<button class="back-btn" id="backBtn">‹</button>','<button class="text-btn" id="nextBtn">Next</button>')}<section class="content"><input class="search" id="memberSearch" placeholder="Search FIDUNIO users" /><div class="chip-row" id="selectedChips"></div><div class="choice-list" id="memberChoices"><p class="small-note">Loading FIDUNIO users…</p></div></section></main>`;
  document.querySelector("#backBtn").onclick=()=>{state.route="newConversation";render()};
  const draw=(term="")=>{const selected=new Set(state.newGroupMembers),choices=document.querySelector("#memberChoices"),chips=document.querySelector("#selectedChips");if(!choices||!chips)return;chips.innerHTML=state.newGroupMembers.length?groupCandidates.filter(p=>selected.has(p.uid)).map(p=>`<span class="person-chip">${esc(p.displayName||p.email||p.uid)}</span>`).join(""):'<span class="small-note">Select at least 2 people for the group.</span>';choices.innerHTML=groupCandidates.filter(p=>String(p.displayName||p.email||p.uid).toLowerCase().includes(term.toLowerCase())).map(p=>`<button class="member-option ${selected.has(p.uid)?"selected":""}" data-id="${p.uid}"><div class="avatar">${initials(p.displayName||p.email||"U")}</div><div><strong>${esc(p.displayName||p.email||"FIDUNIO user")}</strong><div class="preview">FIDUNIO account</div></div><div class="checkmark">${selected.has(p.uid)?"✓":""}</div></button>`).join("")||'<p class="small-note">No matching FIDUNIO users.</p>';document.querySelectorAll("#memberChoices .member-option").forEach(btn=>btn.onclick=()=>{const id=btn.dataset.id;state.newGroupMembers=selected.has(id)?state.newGroupMembers.filter(x=>x!==id):[...state.newGroupMembers,id];draw(document.querySelector("#memberSearch").value);});document.querySelector("#nextBtn").disabled=state.newGroupMembers.length<2;};
  draw();listCloudUsers().then(rows=>{groupCandidates=rows||[];draw(document.querySelector("#memberSearch")?.value||"");}).catch(err=>{firebaseError=plainSendProblem(err);document.querySelector("#memberChoices").innerHTML=`<p class="warning-note">${esc(firebaseError)}</p>`;});document.querySelector("#memberSearch").oninput=e=>draw(e.target.value);document.querySelector("#nextBtn").onclick=()=>{if(state.newGroupMembers.length>=2){state.route="groupName";render();}};
}

function renderGroupName(){
  const selected=groupCandidates.filter(p=>state.newGroupMembers.includes(p.uid));
  app.innerHTML=`<main class="app-shell">${shellTop("Group Details",'<button class="back-btn" id="backBtn">‹</button>')}<section class="content"><div class="card"><label class="form-label" for="groupNameInput">Group name</label><input class="text-input" id="groupNameInput" maxlength="120" placeholder="Enter a group name" value="${esc(state.newGroupName)}" /><div class="section-title">Members</div><div class="chip-row">${selected.map(p=>`<span class="person-chip">${esc(p.displayName||p.email||p.uid)}</span>`).join("")}</div><p class="small-note">New members begin at join time. Group messages use account-authoritative end-to-end encryption.</p></div><button class="primary" id="createGroupBtn">Create Group</button></section></main>`;
  document.querySelector("#backBtn").onclick=()=>{state.route="newGroup";render()};const input=document.querySelector("#groupNameInput"),btn=document.querySelector("#createGroupBtn");const validate=()=>{state.newGroupName=input.value;btn.disabled=!input.value.trim()||state.newGroupMembers.length<2;};input.oninput=validate;validate();btn.onclick=async()=>{btn.disabled=true;btn.textContent="Creating…";try{const group=await createCloudGroup(state.newGroupName.trim(),state.newGroupMembers);mergeCloudGroup(group);state.selectedId=group.id;state.newGroupMembers=[];state.newGroupName="";state.route="chat";await persistState();beginCloudGroupMessageSubscription(group.id);render();}catch(err){alert("Could not create group: "+(err?.message||err));btn.disabled=false;btn.textContent="Create Group";}};
}

function chatStatusMarkup(c){
  const visibleFirebaseError=isGroup(c)?(groupMessageStreamLifecycle.errorFor(c.id)||cloudGroupSubscriptionError||firebaseError):firebaseError;
  const blockedByMe=directConversationBlockedByMe(c);
  const waitingForNotifiedMessage=pendingNotificationRoute&&String(pendingNotificationRoute.conversationId)===String(c?.id)&&!notificationMessageHasProjected(pendingNotificationRoute);
  return `${waitingForNotifiedMessage?'<div class="status-banner" role="status">Loading new message…</div>':""}${blockedByMe?'<div class="info-banner" role="status">You blocked this user. Direct sending, attachments, reactions, and read receipts are disabled until you unblock them in Settings → Safety.</div>':""}${state.online?"":'<div class="status-banner">Offline — messages will be queued and sent automatically when connection returns.</div>'}${visibleFirebaseError?`<div class="status-banner" role="alert">Firebase connection problem: ${esc(visibleFirebaseError)}</div>`:""}${isGroup(c)?'<div class="info-banner">New members see conversation only from their join time unless an admin explicitly grants earlier history.</div>':""}`;
}
function renderChat(){
  const c=currentConversation();
  if(!c){state.selectedId=null;state.route="messages";return renderMessages();}
  const msgs=state.messages[state.selectedId]||[];
  const blockedByMe=directConversationBlockedByMe(c);
  const existingComposerState=composerStateByConversation.get(String(c.id));
  const viewport=String(pendingChatViewport?.conversationId||"")===String(c.id)
    ?pendingChatViewport
    :latestChatViewport(c.id);
  pendingChatViewport=viewport;
  const chatMarkup=`
      <header class="topbar">
        <button class="back-btn icon-2d" id="backBtn" aria-label="Back">${icon2d("back",23)}</button>
        <div class="chat-header-title">
          <strong id="activeChatName">${esc(c.name)}</strong>
          ${chatHeaderStatusMarkup(c)}
        </div>
        ${(fidunioFeatures.calls&&c?.cloud&&!isGroup(c)&&c.peerUid&&!blockedByMe)?`<button class="icon-btn icon-2d" id="callBtn" aria-label="Call ${esc(c.name)}">${icon2d("phone",23)}</button>`:""}
        ${(isGroup(c)||c?.cloud)?`<button class="icon-btn icon-2d" id="infoBtn" aria-label="Info">${icon2d("info",23)}</button>`:`<span class="topbar-spacer"></span>`}
        ${isWideLayout()?"":mainSignOutMarkup()}
      </header>
      <div id="chatStatusRegion">${chatStatusMarkup(c)}</div>
      <section class="chat" id="chatArea">${renderConversationMessages(msgs,c)}</section>
      <section class="composer-wrap">
        <div class="quick-row">${state.quickPhrases.map(q=>`<button class="quick-chip" data-quick="${esc(q)}" ${blockedByMe?"disabled":""}>${esc(q)}</button>`).join("")}</div>
        <div class="small-note" style="display:flex;align-items:center;gap:8px;margin:0 4px 6px"><label for="disappearSelect">Disappearing:</label><select id="disappearSelect" aria-label="Disappearing message duration" ${blockedByMe?"disabled":""}>${DISAPPEARING_COMPOSE_PRESETS.map(p=>`<option value="${p.value??"off"}" ${(readConversationDisappearSelection(state.disappearingByConversation,c.id)??null)===p.value?"selected":""}>${esc(p.label)}</option>`).join("")}</select><span>${esc(composeDisappearLabel(readConversationDisappearSelection(state.disappearingByConversation,c.id)))}</span></div>
        ${c.cloudGroup&&existingComposerState?.replyTo?`<div class="card" style="margin:0 4px 8px;padding:9px 11px;border-left:4px solid currentColor;display:flex;gap:10px;align-items:center"><div style="min-width:0;flex:1"><strong>Replying to ${existingComposerState.replyTo.isSelf?"yourself":esc(existingComposerState.replyTo.sender)}</strong><div class="small-note" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(existingComposerState.replyTo.preview)}</div></div><button class="icon-btn" id="replyCancelBtn" type="button" aria-label="Cancel reply">×</button></div>`:""}
        <div class="compose-line">
          <button class="more-btn icon-2d" id="moreBtn" aria-label="More tools" ${blockedByMe?"disabled":""}>${icon2d("plus",24)}</button>
          <textarea id="messageBox" data-conversation-id="${esc(c.id)}" rows="1" placeholder="${blockedByMe?"Blocked — unblock in Settings → Safety":"Type a message…"}" ${blockedByMe?"disabled":""}>${esc(existingComposerState?.draft||"")}</textarea>
          <button class="send-btn icon-2d" id="sendBtn" aria-label="Send" ${blockedByMe?"disabled":""}>${icon2d("send",24)}</button>
        </div>
        <div class="tool-panel ${state.toolsOpen?"open":""}" id="toolPanel">
          ${toolButton("photo","Photo")}${toolButton("file","File")}
          ${toolButton("voice","Audio")}${toolButton("video","Video")}
        </div>
      </section>`;
  if(isWideLayout()){
    app.innerHTML=`<main class="app-shell tablet-shell">${renderConversationSidebar()}<section class="tablet-chat-pane">${chatMarkup}</section></main>`;
    drawTabletConversationList();
    const tSearch=document.querySelector("#tabletSearchBox");
    if(tSearch) tSearch.oninput=e=>drawTabletConversationList(e.target.value);
    const tSettings=document.querySelector("#tabletSettingsBtn");
    if(tSettings) tSettings.onclick=()=>{state.route="settings";render()};
    const tNew=document.querySelector("#tabletNewBtn");
    if(tNew) tNew.onclick=()=>{state.route="newConversation";render()};
    bindTabletNavigation();
  }else{
    app.innerHTML=`<main class="app-shell">${chatMarkup}</main>`;
  }
  bindMainSignOut();
  const callBtn=document.querySelector("#callBtn");if(callBtn)callBtn.onclick=()=>void startCallFromChat(c);
  watchCallLines(c);
  document.querySelector("#backBtn").onclick=()=>{state.route="messages";render()};
  const infoBtn=document.querySelector("#infoBtn");
  if(infoBtn)infoBtn.onclick=async()=>{
    if(isGroup(c)){state.route="groupInfo";return render();}
    state.modal={type:"directChatInfo",conversationId:c.id};
    return render();
  };
  document.querySelector("#moreBtn").onclick=()=>{state.toolsOpen=!state.toolsOpen;render()};
  const replyCancelBtn=document.querySelector("#replyCancelBtn");if(replyCancelBtn)replyCancelBtn.onclick=()=>clearGroupReplyComposer(c.id);
  const disappearSelect=document.querySelector("#disappearSelect");
  if(disappearSelect)disappearSelect.onchange=()=>{state.disappearingByConversation=writeConversationDisappearSelection(state.disappearingByConversation,c.id,disappearSelect.value==="off"?null:Number(disappearSelect.value));persistSoon();render();};
  document.querySelectorAll(".quick-chip").forEach(btn=>btn.onclick=()=>{
    const box=document.querySelector("#messageBox");box.value=btn.dataset.quick;box.focus();
  });
  document.querySelectorAll(".tool").forEach(btn=>btn.onclick=()=>{const label=btn.textContent.trim();if(c.cloudGroup&&composerStateByConversation.get(String(c.id))?.replyTo){alert("Send or cancel the text reply before attaching a file.");return;}if(label==="Photo"||label==="Video"||label==="Audio"){state.modal={type:label==="Photo"?"photoSource":label==="Video"?"videoSource":"audioSource"};return render();}const map={File:["file","*/*",false]};const action=map[label];if(action)chooseAndSendAttachment(...action);});
  const box=document.querySelector("#messageBox");
  const saveComposerState=()=>{
    const prior=composerStateByConversation.get(String(c.id))||{};
    composerStateByConversation.set(String(c.id),{...prior,draft:box.value,focused:document.activeElement===box,selectionStart:box.selectionStart,selectionEnd:box.selectionEnd,height:box.style.height||""});
  };
  box.addEventListener("input",()=>{box.style.height="46px";box.style.height=Math.min(box.scrollHeight,120)+"px";saveComposerState();if(!isWideLayout())syncPhoneChatComposerInset({scrollBottom:true});});
  box.addEventListener("focus",saveComposerState);
  bindPhoneKeyboardLift();
  box.addEventListener("focus",()=>{liftPhoneComposerAboveKeyboard();setTimeout(liftPhoneComposerAboveKeyboard,350);});
  box.addEventListener("blur",()=>setTimeout(liftPhoneComposerAboveKeyboard,350));
  box.addEventListener("blur",saveComposerState);
  box.addEventListener("select",saveComposerState);
  /* Keyboard stickers (iOS) and pasted pictures arrive as a paste with an image.
   * A text box cannot hold a picture, so FIDUNIO sends it as a photo. Text paste
   * is left untouched. (2026-11-24, FID-IOS-STICKER) */
  box.addEventListener("paste",event=>{
    const file=imageFileFromClipboard(event.clipboardData);
    if(!file)return;
    event.preventDefault();
    void sendKeyboardImage(file);
  });
  document.querySelector("#sendBtn").onclick=async event=>{
    const button=event.currentTarget;button.disabled=true;
    try{await sendCurrent();}catch(err){console.warn("Send failed",err);alert(plainSendProblem(err));}finally{if(button.isConnected)button.disabled=false;}
  };
  box.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();document.querySelector("#sendBtn")?.click();}});
  bindChatMessageProjectionActions();
  scheduleChatViewportRestore(c.id,viewport,chatRenderGeneration);
}

/* 24 Dec (owner, fix B): on a phone the iPhone keyboard covered the message box (or the screen scrolled it out of
 * view), so it could not be pressed and held for Paste. Keep the box just above the keyboard, using the part of the
 * screen the keyboard leaves visible. Phones only; the iPad/tablet layout and Android are unchanged (no keyboard
 * overlap is measured there, so nothing moves). */
let phoneKeyboardLiftBound=false;
function liftPhoneComposerAboveKeyboard(){
  const composer=document.querySelector(".composer-wrap"),vv=window.visualViewport;
  if(!composer)return;
  if(!vv||isWideLayout()){composer.style.bottom="";return;}
  const covered=Math.round(window.innerHeight-(vv.height+vv.offsetTop));
  composer.style.bottom=covered>40?`${covered}px`:"";
  syncPhoneChatComposerInset();
}
function bindPhoneKeyboardLift(){
  if(phoneKeyboardLiftBound||!window.visualViewport)return;
  phoneKeyboardLiftBound=true;
  window.visualViewport.addEventListener("resize",liftPhoneComposerAboveKeyboard);
  window.visualViewport.addEventListener("scroll",liftPhoneComposerAboveKeyboard);
}
function syncPhoneChatComposerInset({scrollBottom=false}={}){
  const chat=document.querySelector("#chatArea"),composer=document.querySelector(".composer-wrap");
  if(!chat||!composer||isWideLayout())return;
  const inset=Math.ceil(composer.getBoundingClientRect().height)+14;
  chat.style.paddingBottom=`${inset}px`;
  if(scrollBottom)window.scrollTo(0,Math.max(document.documentElement.scrollHeight,document.body.scrollHeight));
}

function groupSenderDisplayName(m,c){
  if(c?.type!=="group"&&!c?.cloudGroup)return "";
  const senderUid=String(m?.senderUid||(m?.mine?firebaseUser?.uid:"")||"");
  const member=(Array.isArray(c?.members)?c.members:[]).find(row=>String(row?.id||row?.uid||"")===senderUid);
  return member?.name||m?.sender||(m?.mine?"You":"FIDUNIO member");
}

function messageCalendarDate(value){
  const d=value instanceof Date?value:value?.toDate?.()||new Date(value);
  return d instanceof Date&&!Number.isNaN(d.getTime())?d:null;
}
function messageDayKey(value){
  const d=messageCalendarDate(value);
  return d?`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`:"";
}
function messageDayLabel(value){
  const d=messageCalendarDate(value);
  return d?new Intl.DateTimeFormat("en-US",{month:"long",day:"numeric",year:"numeric"}).format(d):"";
}
function messageDisplayTime(m){
  const explicit=String(m?.time||"").trim();
  if(explicit)return explicit;
  const d=messageCalendarDate(m?.createdAt);
  return d?new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit"}).format(d):"";
}
function renderConversationMessages(msgs,c){
  let priorDay="";
  /* Edit message (1.1.90): each original shows its latest edit; edit messages that found their original are hidden. */
  return mergeCallLines(projectEditedMessages(msgs),c).map(m=>{
    const day=m?.system?"":messageDayKey(m?.createdAt);
    const separator=day&&day!==priorDay?`<div class="chat-date-separator"><span>${esc(messageDayLabel(m.createdAt))}</span></div>`:"";
    if(day)priorDay=day;
    if(m?.callLine)return separator+`<div class="chat-date-separator call-line" data-call-line="${esc(m.id)}"><span>${icon2d("phone",18)} ${esc(m.callLine)} · ${esc(m.createdAt.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}))}</span></div>`;
    return separator+renderBubble(m,c);
  }).join("");
}

/* Copy (2026-11-24, FID-COPYPASTE): press-and-hold opens FIDUNIO's own action
 * sheet, so the system text-selection menu never appears; Copy lives there.
 * Only the readable text is copied (never an attachment descriptor). */
/* 1.1.92 (owner 25 Dec): "Cannot see the picture that you are replying to". A reply to a photo shows a small copy of
 * that photo in the quote (tap it to see it large). Only this phone's own copy of the photo is used; nothing new is
 * sent, so replies from older versions show it too. */
function replyQuoteThumb(c,reply){
  const orig=(state.messages[c.id]||[]).find(x=>String(x.id)===String(reply.replyToMessageId));
  const od=orig&&parseAttachmentDescriptor(orig.text);
  if(!od||od.kind!=="photo")return"";
  const runtime=attachmentRuntime.get(attachmentRuntimeKey(c.id,orig.id));
  if(!runtime){queueMicrotask(()=>loadAttachment(c.id,orig,od));return"";}
  if(runtime.status!=="ready"||!runtime.result?.url)return"";
  return`<button class="attachment-media-open reply-thumb" type="button" data-conversation-id="${esc(c.id)}" data-message-id="${esc(orig.id)}" aria-label="View the photo being replied to" style="flex:0 0 auto;padding:0;border:0;background:none"><img src="${esc(runtime.result.url)}" alt="Photo" style="width:56px;height:56px;object-fit:cover;border-radius:8px;display:block"></button>`;
}
function messageCopyText(m){
  if(!m||m.system||parseHelpCard(m.text))return"";
  const reply=parseGroupReplyDescriptor(m.text);
  if(reply)return String(reply.text||"");
  if(parseAttachmentDescriptor(m.text))return"";
  return String(m.text||"");
}
async function copyTextToClipboard(text){
  const value=String(text||"");if(!value)return false;
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);return true;}}catch{}
  const area=document.createElement("textarea");
  area.value=value;area.setAttribute("readonly","");area.style.position="fixed";area.style.opacity="0";area.style.top="0";
  document.body.appendChild(area);area.select();area.setSelectionRange(0,value.length);
  let ok=false;try{ok=document.execCommand("copy");}catch{}
  area.remove();return ok;
}
/* Link previews (owner, 23 Dec): read by this phone, one page at a time (serialized), kept for this session only.
 * The FIDUNIO server never sees the link. Web app: plain tappable link (browsers cannot read other sites). */
const linkPreviews=new Map();let linkPreviewQueue=Promise.resolve();
/* A preview that arrives while a pop-up is open (e.g. "Open this link?") waits until the pop-up is closed, so the
 * redraw can never change the pop-up under the finger (iPhone simulator, 24 Dec). */
function redrawForLinkPreview(){
  if(!state.unlocked||!(state.route==="chat"||state.route==="help"||state.route==="helpAlert"))return;
  if(state.modal){setTimeout(redrawForLinkPreview,1500);return;}
  render({background:true});
}
function linkPreviewFor(text){
  const href=firstWebLink(text);if(!href||!linkPagesReadable())return"";
  const known=linkPreviews.get(href);
  /* A page that could not be read (no connection, FIDUNIO in the background) is tried again after 30 s. */
  const retry=known&&known.failedAt&&Date.now()-known.failedAt>30000&&document.visibilityState==="visible";
  if(known===undefined||retry){
    linkPreviews.set(href,"pending");
    linkPreviewQueue=linkPreviewQueue.then(async()=>{
      let preview=null,readFailed=true;
      try{const page=await readLinkPage(href);if(page){readFailed=false;preview=parseLinkPreviewHtml(page.html,href);}}catch{}
      linkPreviews.set(href,readFailed?{failedAt:Date.now()}:preview);
      if(readFailed&&state.unlocked)setTimeout(redrawForLinkPreview,31000);
      if(preview)redrawForLinkPreview();
    });
    return"";
  }
  return known&&known!=="pending"&&!known.failedAt?linkPreviewMarkup(known):"";
}
/* Edit own message (1.1.90, owner 24 Dec): the edit goes out as a NEW encrypted message naming the original
 * (message-edit-policy.js), so every FIDUNIO version shows it: 1.1.90+ in place with "Edited", older versions as
 * a readable "✏️ Edited: …" message. No database rule change. Only plain text this account sent and the server
 * has; not a photo or file, a HELP card, a group reply or a disappearing message. On unless the database's
 * features switch says messageEdit: false. */
/* The text the person sees for a message (its latest edit, if any). */
function displayedMessageText(c,m){const shown=projectEditedMessages(state.messages[c?.id]||state.messages[String(c?.id)]||[]).find(x=>String(x.id)===String(m?.id));return String(shown?.text??m?.text??"");}
function messageEditable(c,m){
  if(fidunioFeatures.messageEdit===false||!m||!m.mine||m.system||!c||!(c.cloud||c.cloudGroup))return false;
  if(!["sent","delivered","read"].includes(m.state)||m.authoritativeSource===false||Number(m.disappearAfterSeconds)>0)return false;
  if(directConversationBlockedByMe(c))return false;
  const text=String(m.originalText||m.text||"");if(!text||text.startsWith("[Encrypted")||text.startsWith("[Warning:"))return false;
  if(parseEditMessage(text)||parseHelpCard(text)||parseAttachmentDescriptor(text)||parseGroupReplyDescriptor(text))return false;
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(String(m.id||"")))return false;
  const minutes=Number(fidunioFeatures.editWindowMinutes)||0;
  const at=m.createdAt instanceof Date?m.createdAt.getTime():Date.parse(m.createdAt||"")||0;
  if(minutes>0&&at&&Date.now()-at>minutes*60000)return false;
  return true;
}
/* One edit at a time (serialized). Like any message: written to the Outbox (survives a restart) and then sent;
 * until the server has it, the edit shows as its own message with Sending / Not sent. */
let messageEditQueue=Promise.resolve();
function editMessageForApp(c,m,text){
  const run=async()=>{
    assertMessageSafety(text);
    if(!firebaseUser)throw new Error("Sign in first.");
    const editText=encodeEditMessage(String(m.id),text);
    if(c.cloudGroup){await sendHelpGroupText(c.id,editText);return;}
    const conversationId=String(c.id);
    const row={id:crypto.randomUUID(),mine:true,text:editText,time:nowTime(),createdAt:new Date(),state:state.online?"sending":"queued",cloud:true};
    if(!state.messages[conversationId])state.messages[conversationId]=[];
    state.messages[conversationId].push(row);
    c.preview=messagePreview(editText);c.time=row.time;
    await queueOutboxMessage(conversationId,row);
    await persistState();
    render({background:true});
    if(state.online)await flushQueuedAfterAuthoritativeReconcile();
  };
  const job=messageEditQueue.then(run,run);messageEditQueue=job.catch(()=>{});return job;
}
function descriptorOrHelp(text){return !!(parseHelpCard(text)||parseAttachmentDescriptor(text));}
function renderBubble(m,c){
  if(m.system) return `<div class="day-divider">${esc(m.text)} • ${esc(m.time)}</div>`;
  const label=m.state==="waiting-wifi"?"Waiting for Wi-Fi":m.state==="queued"?"Queued":m.state==="sending"?"Sending":m.state==="sent"?"Sent":
    m.state==="delivered"?"Delivered":m.state==="failed"?"Failed":"Read";
  const cls=(m.state==="queued"||m.state==="waiting-wifi")?"state-queued":m.state==="failed"?"state-failed":"";
  const hasMessageAction=!m.system;
  const helpCard=parseHelpCard(m.text);
  const reply=helpCard?null:parseGroupReplyDescriptor(m.text);
  const descriptor=reply||helpCard?null:parseAttachmentDescriptor(m.text);
  let messageContent=helpCard?renderHelpCardBubble(helpCard):reply
    ?`<div class="reply-quote" style="border-left:3px solid currentColor;padding:5px 8px;margin-bottom:7px;opacity:.82;display:flex;gap:8px;align-items:center">${replyQuoteThumb(c,reply)}<div><strong>${esc(reply.replyToSender)}</strong><div class="small-note">${esc(reply.replyPreview)}</div></div></div><div class="msg-text">${linkifyMessageText(reply.text)}</div>${linkPreviewFor(reply.text)}`
    :`<div class="msg-text">${linkifyMessageText(m.text)}</div>${descriptorOrHelp(m.text)?"":linkPreviewFor(m.text)}`;
  if(descriptor){
    const key=attachmentRuntimeKey(c.id,m.id),runtime=attachmentRuntime.get(key);
    if(m.state==="waiting-wifi"){
      messageContent=`<div class="attachment-card attachment-loading">Waiting for Wi-Fi<span class="attachment-error-detail">${esc(descriptor.name||"Large attachment")}</span></div>`;
    }else if(m.state==="failed"){
      messageContent=`<div class="attachment-card attachment-error">${descriptor.kind==="video"?"Video":descriptor.kind==="photo"?"Photo":"Attachment"} was not sent.<span class="attachment-error-detail">Press and hold this message to delete it, then try sending again.</span></div>`;
    }else if((m.state==="sending"||m.state==="queued")&&!runtime){
      messageContent=`<div class="attachment-card attachment-loading">Sending ${descriptor.kind==="photo"?"photo":"attachment"}…</div>`;
    }else{
      if(!runtime)queueMicrotask(()=>loadAttachment(c.id,m,descriptor));
      if(runtime?.status==="ready"){
        const result=runtime.result,isImage=result.kind==="photo"||String(result.type||"").startsWith("image/"),isVideo=result.kind==="video"||String(result.type||"").startsWith("video/"),isAudio=result.kind==="audio"||String(result.type||"").startsWith("audio/");
        messageContent=isImage
          ?`<button class="attachment-image-link attachment-media-open" type="button" data-conversation-id="${esc(c.id)}" data-message-id="${esc(m.id)}" aria-label="View ${esc(result.name)} larger"><img class="message-photo" src="${esc(result.url)}" alt="${esc(result.name)}"></button>`
          :isVideo
            ?`<div class="attachment-video-card"><video class="message-video" src="${esc(result.url)}" controls playsinline preload="metadata" aria-label="${esc(result.name)}"></video><button class="attachment-media-open attachment-view-larger" type="button" data-conversation-id="${esc(c.id)}" data-message-id="${esc(m.id)}">View larger</button></div>`
            :isAudio
              ?`<div class="attachment-audio-card"><audio class="message-audio" src="${esc(result.url)}" controls preload="metadata" aria-label="${esc(result.name)}"></audio><div class="small-note">${esc(result.name)}</div></div>`
              :`<a class="attachment-card attachment-file" href="${esc(result.url)}" download="${esc(result.name)}">📎 ${esc(result.name)}</a>`;
      }else if(runtime?.status==="error"){
        messageContent=`<div class="attachment-card attachment-error">${descriptor.kind==="photo"?"Photo":"Attachment"} could not be opened.<span class="attachment-error-detail">${esc(runtime.error?.message||"Unknown attachment error")}</span><button class="attachment-retry" type="button" data-conversation-id="${esc(c.id)}" data-message-id="${esc(m.id)}">Try Again</button></div>`;
      }else messageContent=`<div class="attachment-card attachment-loading">Loading ${descriptor.kind==="photo"?"photo":"attachment"}…</div>`;
    }
  }
  const groupSender=groupSenderDisplayName(m,c);
  const displayTime=messageDisplayTime(m);
  const pendingPreview=pendingWebReactionPreviews.get(reactionPreviewKey(c.id,m.id));
  const visibleReactions=pendingPreview?.uid===firebaseUser?.uid
    ?applyMessageReactionIntent(m.reactions,pendingPreview.uid,pendingPreview.reaction,pendingPreview.intent)
    :m.reactions;
  const reactionSummary=summarizeMessageReactions(visibleReactions,firebaseUser?.uid||"");
  const reactionMarkup=reactionSummary.length?`<div class="message-reactions" aria-label="Message reactions">${reactionSummary.map(item=>c?.cloudGroup
    ?`<button type="button" class="message-reaction-chip ${item.mine?"mine":""}" data-conversation-id="${esc(c.id)}" data-message-id="${esc(m.id)}" data-reaction="${esc(item.emoji)}" aria-label="See who reacted with ${esc(item.emoji)}">${esc(item.emoji)}${item.count>1?` <span class="message-reaction-count">${item.count}</span>`:""}</button>`
    :`<span class="message-reaction-chip ${item.mine?"mine":""}">${esc(item.emoji)}${item.count>1?` <span class="message-reaction-count">${item.count}</span>`:""}</span>`
  ).join("")}</div>`:"";
  return `<div class="msg-row ${m.mine?"mine":""} ${hasMessageAction?"pending-message-action":""}" ${hasMessageAction?`data-message-id="${esc(m.id)}" data-conversation-id="${esc(c.id)}" role="button" tabindex="0" aria-label="${label} message. Press and hold for actions."`:""}>
    ${groupSender?`<div class="sender-label"><span class="sender-name">${esc(groupSender)}</span><span class="sender-time">${esc(displayTime)}</span></div>`:""}
    <div class="bubble">
      ${messageContent}
      <div class="msg-meta"><span>${esc(m.time)}</span>${m.editedAtMs?'<span class="msg-edited">Edited</span>':""}${m.mine?`<span class="${cls}">${label}</span>`:""}</div>
      ${reactionMarkup}
    </div>
  </div>`;
}

function bindPendingMessageActions(){
  document.querySelectorAll(".pending-message-action").forEach(row=>{
    let timer=null,startX=0,startY=0;
    const clear=()=>{if(timer){clearTimeout(timer);timer=null;}};
    const open=()=>{clear();try{window.getSelection()?.removeAllRanges();}catch{}state.modal={type:"pendingMessage",messageId:row.dataset.messageId,conversationId:row.dataset.conversationId};render();};
    row.oncontextmenu=e=>{if(e.target.closest?.(".message-reaction-chip[data-reaction]"))return;e.preventDefault();open();};
    row.onpointerdown=e=>{if(e.button!==0||e.target.closest?.(".message-reaction-chip[data-reaction]")||e.target.closest?.("a.msg-link"))return;startX=e.clientX;startY=e.clientY;clear();timer=setTimeout(open,650);};
    row.onpointermove=e=>{if(Math.abs(e.clientX-startX)>10||Math.abs(e.clientY-startY)>10)clear();};
    row.onpointerup=clear;row.onpointercancel=clear;row.onpointerleave=clear;
    row.onkeydown=e=>{if(e.target!==row)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}};
  });
}

function selectedAttachmentNetworkDecision(file){
  const network=readBrowserAttachmentNetworkState(navigator);
  return evaluateLargeAttachmentNetworkPolicy({enabled:!!state.settings.wifiAttachments,size:file?.size||0,online:network.online,networkType:network.networkType});
}
function conversationForAttachmentRecord(record){
  return state.conversations.find(conversation=>String(conversation.id)===String(record?.conversationId))||null;
}
function projectSelectedAttachmentRecord(record,messageState){
  const c=conversationForAttachmentRecord(record);
  if(!c)return false;
  record.stagedMessage.state=messageState;
  record.stagedMessage.ephemeralAttachmentWait=messageState==="waiting-wifi";
  if(!record.projected){
    if(c.cloudGroup)optimisticOutgoingProjection.stage(c.id,record.stagedMessage);
    if(!state.messages[c.id])state.messages[c.id]=[];
    if(!state.messages[c.id].some(message=>String(message.id)===String(record.messageId)))state.messages[c.id].push(record.stagedMessage);
    record.projected=true;
  }
  if(messageState!=="waiting-wifi"){
    c.preview=messagePreview(record.previewText);
    c.time=record.stagedMessage.time;
  }
  render({background:state.route!=="chat"||String(state.selectedId)!==String(c.id)});
  return true;
}
function createSelectedAttachmentRecord(kind,file,c){
  const messageId=crypto.randomUUID(),attachmentId=crypto.randomUUID(),originalName=file.name||`${kind}-${Date.now()}`,originalType=file.type||"application/octet-stream";
  const previewText=JSON.stringify({fidunioAttachment:1,attachmentId,kind,name:originalName,type:originalType,size:file.size});
  const stagedMessage=stampOutgoingDisappearSelection({id:messageId,mine:true,text:previewText,time:nowTime(),createdAt:new Date(),state:"sending",cloud:true,attachment:{kind,name:originalName,type:originalType,size:file.size}},readConversationDisappearSelection(state.disappearingByConversation,c.id));
  return{kind,file,conversationId:String(c.id),messageId,attachmentId,originalName,originalType,previewText,stagedMessage,projected:false};
}
function attachLocalSelectedFilePreview(record){
  const c=conversationForAttachmentRecord(record);if(!c)return;
  const previewUrl=URL.createObjectURL(record.file);
  localAttachmentPreviewUrls.add(previewUrl);
  attachmentRuntime.set(attachmentRuntimeKey(c.id,record.messageId),{status:"ready",descriptor:parseAttachmentDescriptor(record.previewText),result:{url:previewUrl,name:record.originalName,type:record.originalType,size:record.file.size,kind:record.kind,localPreview:true}});
}
async function continueSelectedAttachmentSend(record){
  const c=conversationForAttachmentRecord(record);
  if(!firebaseUser||(!c?.cloud&&!c?.cloudGroup)){
    if(record?.stagedMessage){record.stagedMessage.ephemeralAttachmentWait=false;record.stagedMessage.state="failed";render({background:true});}
    return alert("Attachments require a signed-in cloud conversation.");
  }
  projectSelectedAttachmentRecord(record,"sending");
  attachLocalSelectedFilePreview(record);
  const {file,messageId,attachmentId,kind,originalName,originalType,stagedMessage}=record;
  try{
    const bytes=new Uint8Array(await file.arrayBuffer());
    const descriptor={attachmentId,messageId,kind,name:originalName,type:originalType,size:file.size,bytes,uid:firebaseUser.uid,conversationId:String(c.id),recipientUid:c.peerUid||null,groupId:c.cloudGroup?String(c.id):null,disappearAfterSeconds:readConversationDisappearSelection(state.disappearingByConversation,c.id)};
    const svc=createAttachmentSendService({stageEncryptedOutbox:async row=>{stagedMessage.text=JSON.stringify({fidunioAttachment:1,attachmentId:row.attachmentId,kind:row.attachmentKind,name:row.manifest.name,type:row.manifest.type,size:row.manifest.size,key:row.attachmentKey,storagePaths:row.storagePaths});stagedMessage.disappearAfterSeconds=row.disappearAfterSeconds;await persistState();render({background:true});},uploadEncryptedAttachment,commitAttachmentMessage:async row=>{if(c.cloudGroup)await queueGroupTextForApp({groupId:c.id,messageId:row.messageId,text:stagedMessage.text,time:stagedMessage.time,disappearAfterSeconds:row.disappearAfterSeconds,persistEncryptedOutbox:persistGroupOutboxPayload});else await queueOutboxMessage(c.id,stagedMessage);await flushQueuedAfterAuthoritativeReconcile();if(!c.cloudGroup)await scheduleAttachmentOutboxRetryIfPending({messageId:row.messageId,readOutboxMessage:getOutboxMessage,scheduleRetry:scheduleReconnectRecovery});},removeEncryptedOutbox:async()=>{}});
    await svc.send(descriptor);
  }catch(err){stagedMessage.ephemeralAttachmentWait=false;stagedMessage.state="failed";await persistState();render({background:true});console.warn("Attachment send failed",err);alert("Attachment could not be sent: "+plainSendProblem(err));}
}
async function resumePendingLargeAttachmentSend(){
  const record=pendingLargeAttachmentSend;
  if(!record)return;
  const decision=selectedAttachmentNetworkDecision(record.file);
  if(!decision.allowed){
    projectSelectedAttachmentRecord(record,"waiting-wifi");
    return;
  }
  pendingLargeAttachmentSend=null;
  await continueSelectedAttachmentSend(record);
}
async function sendSelectedAttachmentFile(kind,file){
  const c=currentConversation();if(!firebaseUser||(!c?.cloud&&!c?.cloudGroup))return alert("Attachments require a signed-in cloud conversation.");
  if(!file)return;
  if(pendingLargeAttachmentSend)return alert("Another attachment is already waiting for Wi-Fi.");
  const originalName=file.name||`${kind}-${Date.now()}`,originalType=file.type||"application/octet-stream";
  try{validateAttachmentSelection({kind,name:originalName,type:originalType,size:file.size});}
  catch(err){const limit=Math.round((ATTACHMENT_LIMITS_V1[kind]||0)/(1024*1024));const label=kind==="video"?"Video":kind==="audio"?"Audio":kind==="photo"?"Photo":"Attachment";alert(`${label} could not be selected: ${err?.message||err}${limit?` Maximum size is ${limit} MB.`:""}`);return;}
  const record=createSelectedAttachmentRecord(kind,file,c);
  const decision=evaluateLargeAttachmentNetworkPolicy({enabled:!!state.settings.wifiAttachments,size:file.size,...readBrowserAttachmentNetworkState(navigator)});
  if(!decision.allowed){
    if(decision.reason==="network-unverified"&&decision.canOverride){
      const sendAnyway=globalThis.confirm?.("Wi-Fi connection cannot be verified. This large attachment may use cellular data. Press OK to Send Anyway, or Cancel to keep it from sending.")===true;
      if(sendAnyway){await continueSelectedAttachmentSend(record);return;}
      alert("Attachment not sent. Connect to verified Wi-Fi, or select it again and choose Send Anyway when prompted.");
      return;
    }
    pendingLargeAttachmentSend=record;
    projectSelectedAttachmentRecord(record,"waiting-wifi");
    return;
  }
  await continueSelectedAttachmentSend(record);
}

function imageFileFromClipboard(data){
  if(!data)return null;
  const items=[...(data.items||[])];
  const fromItems=items.filter(item=>item.kind==="file"&&/^image\//i.test(item.type)).map(item=>item.getAsFile()).find(Boolean);
  if(fromItems)return fromItems;
  return [...(data.files||[])].find(file=>/^image\//i.test(file.type))||null;
}
/* One owner for pictures that come from the keyboard (iOS stickers, Android
 * keyboard GIFs/stickers, pasted pictures). Sent like a picked photo; the
 * picture is kept as it is so stickers keep transparency and GIFs keep moving. */
async function sendKeyboardImage(file){
  const c=currentConversation();
  if(!c||state.route!=="chat"||!state.unlocked)return;
  if(c.cloudGroup&&composerStateByConversation.get(String(c.id))?.replyTo){alert("Send or cancel the text reply before sending a picture.");return;}
  if(directConversationBlockedByMe(c))return alert(blockedDirectMessage());
  const type=String(file.type||"image/png").toLowerCase();
  const ext=type.split("/")[1]?.replace("jpeg","jpg").replace(/[^a-z0-9]/g,"")||"png";
  const named=file.name&&file.name!=="image."+ext&&!/^image\.(png|gif|jpe?g|webp)$/i.test(file.name)?file:new File([file],`picture-${Date.now()}.${ext}`,{type});
  await sendSelectedAttachmentFile("photo",named);
}
window.addEventListener("fidunio-keyboard-image",event=>{
  const detail=event?.detail||{};
  try{
    const raw=atob(String(detail.data||""));const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    if(!bytes.length)return;
    const type=String(detail.type||"image/gif");
    void sendKeyboardImage(new File([bytes],String(detail.name||"keyboard-picture"),{type}));
  }catch(error){console.warn("FIDUNIO keyboard picture could not be read",error);}
});
async function chooseAndSendAttachment(kind,accept,capture){
  const c=currentConversation();if(!firebaseUser||(!c?.cloud&&!c?.cloudGroup))return alert("Attachments require a signed-in cloud conversation.");
  if(directConversationBlockedByMe(c))return alert(blockedDirectMessage());
  const input=document.createElement("input");input.type="file";input.accept=accept;if(capture)input.setAttribute("capture","environment");
  const closePicker=()=>{attachmentPickerActive=false;input.remove();};
  input.oncancel=closePicker;
  input.onchange=async()=>{const file=input.files?.[0];closePicker();if(file)await sendSelectedAttachmentFile(kind,file);};
  input.hidden=true;input.setAttribute("aria-hidden","true");document.body.appendChild(input);attachmentPickerActive=true;input.click();
}

async function sendCurrent(){
  if(messageSendInFlight)return;
  const box=document.querySelector("#messageBox");
  const draftText=box.value.trim();
  if(!draftText) return;
  const activeConversation=currentConversation();
  if(directConversationBlockedByMe(activeConversation))throw new Error(blockedDirectMessage());
  assertMessageSafety(draftText);
  messageSendInFlight=true;
  box.value="";
  box.style.height="46px";

  let stagedMessage=null;
  try{
    const conversationId=state.selectedId;
    const c=currentConversation();
    const cloud=!!c?.cloud;
    const cloudGroup=!!c?.cloudGroup;
    const composerKey=String(conversationId),replyTo=cloudGroup?composerStateByConversation.get(composerKey)?.replyTo:null;
    const text=replyTo?encodeGroupReplyDescriptor({replyToMessageId:replyTo.messageId,replyToSender:replyTo.sender,replyPreview:replyTo.preview,text:draftText}):draftText;

  if(cloud && c?.peerUid && !firebaseUser){throw new Error("Sign in before sending an encrypted message.");}

  const m=stagedMessage=stampOutgoingDisappearSelection({
    id:crypto.randomUUID(),
    mine:true,
    text,
    time:nowTime(),
    createdAt:new Date(),
    state:(state.online && (!cloud || firebaseUser))?"sending":"queued",
    cloud
  },readConversationDisappearSelection(state.disappearingByConversation,conversationId));

  if(!state.messages[conversationId]) state.messages[conversationId]=[];
  if(cloudGroup)optimisticOutgoingProjection.stage(conversationId,m);
  state.messages[conversationId].push(m);
  c.preview=messagePreview(text);
  c.time=m.time;
  if(replyTo){const prior=composerStateByConversation.get(composerKey)||{},next={...prior,draft:""};delete next.replyTo;composerStateByConversation.set(composerKey,next);}
  render();

  // The Outbox is authoritative. Group reply metadata remains inside the same encrypted text payload.
  if(cloudGroup){
    m.cloud=true;m.group=true;
    await queueGroupTextForApp({groupId:conversationId,messageId:m.id,text,time:m.time,disappearAfterSeconds:m.disappearAfterSeconds??null,persistEncryptedOutbox:persistGroupOutboxPayload});
  }else await queueOutboxMessage(conversationId,m);
  await persistState();
  render({background:true});

    if(state.online){
      if(cloud || cloudGroup){
        await flushQueuedAfterAuthoritativeReconcile({notifyUser:true});
      }else{
        m.state="failed";
        await persistState();
        render({background:true});
      }
    }
  }catch(err){
    if(stagedMessage){
      stagedMessage.state="failed";
      persistSoon();
      render({background:true});
    }else{
      const currentBox=document.querySelector("#messageBox");
      if(currentBox&&!currentBox.value)currentBox.value=draftText;
    }
    throw err;
  }finally{
    messageSendInFlight=false;
  }
}

function serializeReconnectRecovery(work){
  const run=reconnectRecoveryTail.then(work,work);
  reconnectRecoveryTail=run.catch(()=>{});
  return run;
}
let outboxCycleTail=Promise.resolve();
let outboxCycleRunning=false;
let outboxCyclePending=false;
let outboxCycleNotify=false;
const outboxCancellationRequests=new Set();
async function cancelPendingOutboxMessage(messageId,conversationId){
  const id=String(messageId||"");
  if(!id||!firebaseUser)throw new Error("A signed-in account is required to delete this message.");
  outboxCancellationRequests.add(id);
  try{
    await outboxCycleTail.catch(()=>{});
    const record=await getOutboxMessage(id);
    if(!record){await deleteMessageForMe(conversationId,id);return;}
    const payload=await decryptOutboxRecord(record);
    if(String(payload.conversationId)!==String(conversationId))throw new Error("Message ownership could not be confirmed.");
    await purgeLocalDisappearingMessageTraces(firebaseUser.uid,[id]);
    const c=state.conversations.find(x=>String(x.id)===String(conversationId));
    const last=state.messages[conversationId]?.at(-1);
    if(c&&last){c.preview=messagePreview(last.text);c.time=last.time||"";}
    await persistState();
  }finally{outboxCancellationRequests.delete(id);}
}
async function reconcileOutboxBeforeReplay(){
  if(!state.online||!firebaseUser)return{acceptedOutboxDeleteIds:[],purgeMessageIds:[],replayMessageIds:[],blockedMessageIds:[]};
  return serializeReconnectRecovery(async()=>{
    const records=await getOutboxRecords();
    const decoded=[];
    const authoritativeRemoteIdsByConversation={};
    const authorityKind=new Map();
    for(const record of records){
      let payload;
      try{payload=await decryptOutboxRecord(record);}catch(err){console.warn("Reconnect Outbox decrypt failed; replay blocked",record?.id,err);continue;}
      const conversationId=String(payload.conversationId||"");
      const isGroup=payload.kind==="group-e2ee-v1";
      const isCloud=isGroup||payload.cloud===true;
      if(!isCloud||!conversationId)continue;
      decoded.push({id:record.id,messageId:payload.messageId||record.id,conversationId,groupId:isGroup?conversationId:null,sendAttempted:record.sendAttempted===true});
      authorityKind.set(conversationId,isGroup?"group":"direct");
    }
    for(const [conversationId,kind] of authorityKind){
      authoritativeRemoteIdsByConversation[conversationId]=kind==="group"
        ?await readCloudGroupMessageIdsFromServer(conversationId)
        :await readCloudMessageIdsFromServer(conversationId,firebaseUser.uid);
    }
    const plan=planReconnectOutboxConvergence({messagesByConversation:state.messages,outboxRecords:decoded,authoritativeRemoteIdsByConversation});
    for(const id of plan.acceptedOutboxDeleteIds){
      for(const list of Object.values(state.messages)){
        const row=Array.isArray(list)?list.find(x=>String(x?.id)===String(id)):null;
        if(row){row.serverBacked=true;if(["queued","sending","failed"].includes(row.state))row.state="sent";}
      }
      await removeOutboxMessage(id);
    }
    if(plan.purgeMessageIds.length)await purgeLocalDisappearingMessageTraces(firebaseUser.uid,plan.purgeMessageIds);
    for(const id of plan.blockedMessageIds){
      for(const list of Object.values(state.messages)){
        const row=Array.isArray(list)?list.find(x=>String(x?.id)===String(id)):null;
        if(row&&["queued","sending","failed"].includes(row.state))row.state="failed";
      }
    }
    await persistState();
    return plan;
  });
}
async function requeueUnattemptedSendingOutboxMessages(){
  const records=await getOutboxRecords();
  const requeueIds=new Set(planTimedOutOutboxRequeue({outboxRecords:records,messagesByConversation:state.messages}));
  for(const list of Object.values(state.messages)){
    for(const m of Array.isArray(list)?list:[]){
      if(requeueIds.has(String(m.id)))m.state="queued";
    }
  }
  await persistState();
  render({background:true});
}
async function flushQueuedAfterAuthoritativeReconcile({notifyUser=false}={}){
  if(!state.online||!firebaseUser)return;
  outboxCyclePending=true;
  outboxCycleNotify=outboxCycleNotify||notifyUser;
  if(outboxCycleRunning)return outboxCycleTail;
  outboxCycleRunning=true;
  outboxCycleTail=(async()=>{
    while(outboxCyclePending){
      outboxCyclePending=false;
      const cycleNotify=outboxCycleNotify;
      outboxCycleNotify=false;
      try{
        await awaitBoundedOutboxReconciliation(ensureFirebaseAuthSession(),{stage:"auth-session"});
        const plan=await awaitBoundedOutboxReconciliation(reconcileOutboxBeforeReplay());
        await flushQueued({allowedCloudMessageIds:new Set(plan.replayMessageIds),notifyUser:cycleNotify});
        firebaseError="";
      }catch(err){
        firebaseError=plainSendProblem(err);
        console.warn("Authoritative reconnect reconciliation failed; cloud Outbox replay blocked",err);
        if(isOutboxReconciliationTimeout(err)){
          /* Nothing was sent: keep it queued and try again by itself; no pop-up with database wording (24 Dec). */
          await requeueUnattemptedSendingOutboxMessages();
          scheduleReconnectRecovery();
          render({background:true});
        }else if(cycleNotify){
          render({background:true});
          alert(firebaseError);
        }
      }
    }
  })().finally(()=>{outboxCycleRunning=false;});
  return outboxCycleTail;
}
async function flushQueued({allowedCloudMessageIds=null,notifyUser=false}={}){
  if(!state.online) return;

  let records=[];
  try{
    records=await getOutboxRecords();
  }catch(err){
    console.warn("Outbox read failed",err);
    return;
  }

  for(const [i,record] of records.entries()){
    let payload;
    try{
      payload=await decryptOutboxRecord(record);
    }catch(err){
      console.warn("Outbox decrypt failed; record preserved for recovery",record?.id,err);
      continue;
    }

    // Never delete an Outbox record merely because the normal message cache
    // is missing. Rebuild the visible message from the encrypted Outbox.
    const {c,m}=ensureQueuedMessageFromPayload(payload);
    if(outboxCancellationRequests.has(String(payload.messageId))){m.state="queued";await persistState();continue;}
    const isGroupPayload=payload.kind==="group-e2ee-v1";
    const isCloud=payload.cloud || !!c?.cloud || isGroupPayload;
    if(isCloud&&allowedCloudMessageIds instanceof Set&&!allowedCloudMessageIds.has(String(payload.messageId))){
      m.state=record.sendAttempted===true?"failed":"queued";
      await persistState();
      continue;
    }

    if(isGroupPayload){
      if(!firebaseUser){m.state="queued";await persistState();continue;}
      try{
        m.state="sending";await persistState();
        if(outboxCancellationRequests.has(String(payload.messageId))){m.state="queued";await persistState();continue;}
        await markOutboxSendAttempted(payload.messageId);
        await flushGroupOutboxForApp(payload,{removeEncryptedOutbox:removeOutboxMessage});
        m.state="sent";await persistState();
      }catch(err){m.state="failed";firebaseError=plainSendProblem(err);await persistState();}
      if(state.route==="chat"&&String(state.selectedId)===String(payload.conversationId))render({background:true});
      continue;
    }
    if(isCloud){
      if(!firebaseUser){
        m.state="queued";
        await persistState();
        continue;
      }
      let sendAttempted=record.sendAttempted===true;
      try{
        m.state="sending";
        await persistState();
        if(state.route==="chat"&&String(state.selectedId)===String(payload.conversationId)) render({background:true});

        if(outboxCancellationRequests.has(String(payload.messageId))){m.state="queued";await persistState();continue;}
        /* 24 Dec (owner): the recipient lookup and the encryption are reads only. A slow database there means the
         * message never left the phone, so it stays queued and is retried; it is never marked Failed. The durable
         * "send attempted" mark is set just before the one write that sends it. */
        const peerUid=await awaitBoundedOutboxReconciliation(resolvePeerUidForConversation(payload.conversationId),{stage:"peer-resolution"});
        if(!peerUid)throw new Error("Recipient account identity is unavailable.");
        const encrypted=await awaitBoundedOutboxReconciliation(prepareAccountDirectMessage({uid:firebaseUser.uid,peerUid,conversationId:payload.conversationId,messageId:payload.messageId,text:payload.text,disappearingPurgeVersion:payload.disappearingPurgeVersion??null}),{stage:"envelope-preparation"});
        if(outboxCancellationRequests.has(String(payload.messageId))){m.state="queued";await persistState();continue;}
        await markOutboxSendAttempted(payload.messageId);
        sendAttempted=true;
        if(outboxCancellationRequests.has(String(payload.messageId))){m.state="queued";await persistState();continue;}
        await awaitBoundedOutboxReconciliation(sendCloudMessage(payload.conversationId,{id:payload.messageId,text:"",...encrypted,timeLabel:payload.time,state:"sent",disappearAfterSeconds:payload.disappearAfterSeconds??null}),{stage:"send-confirmation"});

        m.state="sent";
        // Remove the Outbox item only after Firestore confirms the write.
        await removeOutboxMessage(payload.messageId);
        await persistState();
      }catch(err){
        const deliveryDenied=err?.code==="fidunio/direct-delivery-denied";
        if(deliveryDenied){
          // A policy/security denial is terminal for this queued copy. Keeping
          // it in the Outbox would create repeated retries and mislabel a
          // deliberate delivery refusal as a Firebase connectivity problem.
          m.state="failed";
          m.failureReason="delivery-denied";
          firebaseError="";
          await removeOutboxMessage(payload.messageId);
          await persistState();
          if(notifyUser)alert(err?.message||"Message could not be delivered to this conversation.");
        }else{
          // Preserve the Outbox. Only work that never crossed the durable
          // attempt boundary may return to Queued; ambiguous attempted work
          // remains Failed until authoritative reconciliation resolves it.
          m.state=(sendAttempted||timeoutRequiresFailedState(err))?"failed":"queued";
          console.warn("Outbox send not completed",payload.messageId,err);
          firebaseError=plainSendProblem(err);
          await persistState();
          if(m.state==="queued")scheduleReconnectRecovery();
          else if(notifyUser)alert(firebaseError);
        }
      }
    }else{
      m.state="failed";
      await persistState();
    }
  }

  render({background:true});
}
let reconnectRecoveryTimer1=null;
let reconnectRecoveryTimer2=null;
function scheduleReconnectRecovery(){
  if(reconnectRecoveryTimer1) clearTimeout(reconnectRecoveryTimer1);
  if(reconnectRecoveryTimer2) clearTimeout(reconnectRecoveryTimer2);

  // Every cloud replay first performs an explicit server read. Known
  // server-accepted rows have their stale Outbox copy removed; known
  // server-backed disappearing rows that are now absent are purged before
  // any retry. Cache-only state never authorizes replay or purge.
  flushQueuedAfterAuthoritativeReconcile();
  reconnectRecoveryTimer1=setTimeout(()=>{
    if(state.online && firebaseUser) flushQueuedAfterAuthoritativeReconcile();
  },1500);
  reconnectRecoveryTimer2=setTimeout(()=>{
    if(state.online && firebaseUser) flushQueuedAfterAuthoritativeReconcile();
  },4000);
}
function recoverForegroundCloudSession(){if(firebaseUser?.uid)renewWebNotificationLease(firebaseUser.uid);void requestAppActivation("foreground");if(document.visibilityState==="visible"&&state.route==="chat"&&state.selectedId){const c=state.conversations.find(row=>String(row.id)===String(state.selectedId));if(c?.cloudGroup)refreshGroupReadForApp(c.id);else if(c?.cloud)void reconcileVisibleDirectRead(c.id,{forceServer:true});}}
window.addEventListener("online",()=>{
  if(firebaseUser?.uid)renewWebNotificationLease(firebaseUser.uid);
  void requestAppActivation("online");
  void resumePendingLargeAttachmentSend();
});
window.addEventListener("offline",()=>{
  state.online=false;
  void resumePendingLargeAttachmentSend();
  if(reconnectRecoveryTimer1) clearTimeout(reconnectRecoveryTimer1);
  if(reconnectRecoveryTimer2) clearTimeout(reconnectRecoveryTimer2);
  persistSoon();
  void requestAppActivation("offline");
});
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="visible"){recoverForegroundCloudSession();void resumePendingLargeAttachmentSend();}
  /* The features switch is read again whenever FIDUNIO comes back (one small read), so a change needs no restart. */
  if(document.visibilityState==="visible"&&firebaseUser?.uid)void loadFidunioFeaturesSerial(firebaseUser.uid);
  void presenceOwner.visibilityChanged();
});
const attachmentNetworkConnection=navigator.connection||navigator.mozConnection||navigator.webkitConnection||null;
attachmentNetworkConnection?.addEventListener?.("change",()=>{void resumePendingLargeAttachmentSend();});

let lastWideLayout=isWideLayout();
window.addEventListener("resize",()=>{
  const nowWide=isWideLayout();
  if(nowWide!==lastWideLayout){
    lastWideLayout=nowWide;
    if(state.unlocked && (state.route==="chat" || state.route==="messages")) render();
  }
});

window.addEventListener("pageshow",()=>recoverForegroundCloudSession());

function renderGroupInfo(){
  const c=currentConversation();
  if(!c||c.type!=="group"){state.route="chat";return render()}
  const myUid=firebaseUser?.uid||"",isAdmin=Array.isArray(c.adminUids)&&c.adminUids.includes(myUid),isOwner=c.ownerUid===myUid;
  app.innerHTML=`
    <main class="app-shell group-info-shell">
      ${shellTop("Group Info",'<button class="back-btn" id="backBtn">‹</button>')}
      <section class="content">
        <div class="card" style="text-align:center">
<div class="avatar group-avatar" style="margin:0 auto 10px">${initials(c.name)}</div>
<h2 style="font-size:22px;margin:0">${esc(c.name)}</h2>
<p class="small-note">${c.members.length} members • Secure group</p>
${isAdmin?'<button class="secondary" id="renameBtn">Rename Group</button>':''}
        </div>
        <div class="card">
<h2>Members</h2>
${c.members.map(m=>`
  <div class="member-card">
    <div class="avatar">${initials(m.name)}</div>
    <div class="row-main">
      <strong>${esc(m.name)}</strong>
      <span>${esc(m.joinedAt)}</span>
      ${m.historyAccess==="from_join"?'<span class="history-lock">Earlier history hidden</span>':m.historyAccess==="all"?'<span class="history-lock">Earlier history available</span>':""}${isAdmin&&m.id!==myUid?`<button class="row-action historyGrantBtn" data-id="${m.id}">Grant earlier history</button>`:""}
    </div>
    <div>${m.role!=="Member"?`<span class="role-tag">${esc(m.role)}</span>`:""}${isAdmin&&m.id!==c.ownerUid&&m.id!==myUid?` <button class="row-action removeMemberBtn" data-id="${m.id}">Remove</button>`:""}</div>
  </div>`).join("")}
${isAdmin?'<button class="secondary" id="addMemberBtn">＋ Add Member</button>':''}
        </div>
        <div class="card">
<h2>Group Controls</h2>
<div class="row"><div class="row-main"><strong>History policy</strong><span>New members see messages only from the time they join. An administrator may deliberately grant earlier history from the beginning or a selected date.</span></div><span class="role-tag">From join</span></div>
<div class="row"><div class="row-main"><strong>Encryption</strong><span>Account-authoritative group E2EE with membership-bound key epochs.</span></div><span class="role-tag">E2EE</span></div>
<button class="danger-btn" id="bulkDeleteSentBtn">Delete My Sent Messages</button>
        </div>
        ${isOwner?'<p class="small-note">The group owner cannot leave until ownership transfer is deliberately implemented.</p>':'<button class="danger-btn" id="leaveBtn">Leave Group</button>'}
      </section>
    </main>`;
  document.querySelector("#backBtn").onclick=()=>{state.route="chat";render()};
  const rename=document.querySelector("#renameBtn");if(rename)rename.onclick=async()=>{const name=prompt("Rename group:",c.name);if(!name?.trim()||name.trim()===c.name)return;rename.disabled=true;try{await renameGroupForApp(c.id,name.trim());}catch(err){firebaseError=plainSendProblem(err);alert(firebaseError);}finally{render();}};
  const add=document.querySelector("#addMemberBtn");if(add)add.onclick=()=>openAddMemberModal();
  document.querySelectorAll(".historyGrantBtn").forEach(btn=>btn.onclick=()=>{const member=c.members.find(m=>String(m.id)===String(btn.dataset.id));if(!member)return;state.modal={type:"history",memberId:member.id,historyChoice:"beginning",historyDate:""};render();});
  document.querySelectorAll(".removeMemberBtn").forEach(btn=>btn.onclick=async()=>{const member=c.members.find(m=>String(m.id)===String(btn.dataset.id));if(!member||!confirm(`Remove ${member.name} from this group?`))return;btn.disabled=true;try{await removeGroupMemberForApp(c.id,member.id);}catch(err){firebaseError=plainSendProblem(err);alert(firebaseError);}finally{render();}});
  const leave=document.querySelector("#leaveBtn");if(leave)leave.onclick=async()=>{if(!confirm(`Leave ${c.name}? You will lose access to future messages.`))return;leave.disabled=true;try{await leaveGroupForApp(c.id);removeCloudGroupProjection(c.id);state.route="messages";state.selectedId=null;await persistState();}catch(err){firebaseError=plainSendProblem(err);alert(firebaseError);}finally{render();}};
  const bulkDelete=document.querySelector("#bulkDeleteSentBtn");if(bulkDelete)bulkDelete.onclick=()=>{state.modal={type:"bulkDeleteSentConfirm",conversationId:c.id,messageKind:"group",conversationName:c.name};render();};
}

function openAddMemberModal(){
  const c=currentConversation();if(!c)return;
  const revision=++addMemberDirectoryRevision,groupId=String(c.id);
  state.modal={type:"addMember",groupId,revision,options:[],selected:null,loading:true};render();
  const currentIds=new Set(c.members.map(m=>String(m.id)));
  awaitBoundedGroupMemberDirectory(listCloudUsers()).then(rows=>{if(state.modal?.type!=="addMember"||state.modal.revision!==revision||state.modal.groupId!==groupId)return;const available=(rows||[]).filter(p=>!currentIds.has(String(p.uid))).map(p=>({id:p.uid,name:p.displayName||p.email||p.uid}));state.modal={type:"addMember",groupId,revision,options:available,selected:available[0]?.id||null,loading:false};render();}).catch(err=>{firebaseError=plainSendProblem(err);if(state.modal?.type==="addMember"&&state.modal.revision===revision&&state.modal.groupId===groupId){state.modal={type:"addMember",groupId,revision,options:[],selected:null,loading:false,error:firebaseError};render();}});
}

function renderModal(){
  const modal=state.modal;
  const host=document.createElement("div");
  host.className="modal-backdrop";
  if(modal.type==="openLink"){
    /* FID-LINKS: ask before leaving FIDUNIO for a web address (also protects child accounts). */
    host.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="openLinkTitle"><h2 id="openLinkTitle">Open this link?</h2><p class="open-link-address">${esc(modal.href)}</p><p>It opens outside FIDUNIO.</p><div class="modal-actions"><button class="modal-confirm" id="openLinkGo">Open</button><button class="modal-cancel" id="modalCancel">Cancel</button></div></div>`;
    document.body.appendChild(host);
    const close=()=>{state.modal=null;host.remove();render();};
    host.querySelector("#modalCancel").onclick=close;
    host.onclick=e=>{if(e.target===host)close();};
    host.querySelector("#openLinkGo").onclick=()=>{const a=document.createElement("a");a.href=modal.href;a.target="_blank";a.rel="noopener noreferrer nofollow";a.dataset.confirmed="1";a.className="msg-link";a.hidden=true;document.body.appendChild(a);a.click();a.remove();close();};
    return;
  }
  if(modal.type==="attachmentMedia"){
    const runtime=attachmentRuntime.get(attachmentRuntimeKey(modal.conversationId,modal.messageId));
    const result=runtime?.status==="ready"?runtime.result:null;
    if(!result?.url){state.modal=null;return;}
    const isVideo=result.kind==="video"||String(result.type||"").startsWith("video/");
    host.classList.add("attachment-media-backdrop");
    host.innerHTML=`
      <div class="attachment-media-viewer" role="dialog" aria-modal="true" aria-label="${esc(result.name|| (isVideo?"Video":"Photo"))}">
        <button class="attachment-media-close" id="modalCancel" type="button" aria-label="Close larger view">×</button>
        <div class="attachment-media-stage">
          ${isVideo
            ?`<video class="attachment-media-full" src="${esc(result.url)}" controls playsinline preload="metadata" aria-label="${esc(result.name||"Video")}"></video>`
            :`<img class="attachment-media-full" src="${esc(result.url)}" alt="${esc(result.name||"Photo")}">`}
        </div>
      </div>`;
    document.body.appendChild(host);
    const close=()=>{state.modal=null;host.remove();render();};
    host.querySelector("#modalCancel").onclick=close;
    host.onclick=event=>{if(event.target===host)close();};
    /* 1.1.91 (owner 25 Dec): with a picture open, a tap on the message box or a quick reply (Yes, No, OK...) used to be
     * caught by the large view. Now that tap closes the large view and goes where the finger is: the message box gets
     * the keyboard, a quick reply is sent. Taps on the picture itself or the X behave as before. */
    host.addEventListener("click",event=>{
      if(event.target.closest?.(".attachment-media-full,.attachment-media-close"))return;
      const x=event.clientX,y=event.clientY;
      host.style.pointerEvents="none";
      const under=document.elementFromPoint(x,y);
      host.style.pointerEvents="";
      const box=under?.closest?.("#messageBox");
      const quick=under?.closest?.(".composer-wrap button,.quick-row button");
      if(!box&&!quick)return;
      event.stopImmediatePropagation();
      close();
      const again=box?document.querySelector("#messageBox"):null;
      if(again){again.focus();return;}
      const target=document.elementFromPoint(x,y)?.closest?.(".composer-wrap button,.quick-row button");
      if(target)target.click();
    },true);
  } else if(modal.type==="notificationInbox"){
    host.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="notificationInboxTitle">
        <h2 id="notificationInboxTitle">New messages</h2>
        <p>Choose the conversation you want to open.</p>
        <div class="modal-actions" style="display:grid;gap:10px">
          ${modal.options.map((option,index)=>`<button class="modal-confirm notification-route-choice" data-index="${index}">${esc(option.name)}</button>`).join("")}
          <button class="modal-cancel" id="modalCancel">Not now</button>
        </div>
      </div>`;
    document.body.appendChild(host);
    host.querySelectorAll(".notification-route-choice").forEach(button=>button.onclick=()=>{
      const option=modal.options[Number(button.dataset.index)];if(!option)return;
      state.modal=null;host.remove();pendingNotificationRoute=option.route;pendingNotificationInboxMessageIds=option.messageIds;void requestAppActivation("notification-choice");
    });
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render();};
  } else if(modal.type==="photoSource"){
    host.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="photoSourceTitle">
        <h2 id="photoSourceTitle">Send a Picture</h2>
        <p>Choose where your picture comes from.</p>
        <div class="modal-actions">
          <button class="modal-confirm" id="photoLibraryBtn">Photo Library</button>
          <button class="modal-confirm" id="photoCameraBtn">Take a Picture</button>
          <button class="modal-cancel" id="modalCancel">Cancel</button>
        </div>
      </div>`;
    document.body.appendChild(host);
    const choose=capture=>{state.modal=null;host.remove();chooseAndSendAttachment("photo","image/*",capture);};
    host.querySelector("#photoLibraryBtn").onclick=()=>choose(false);
    host.querySelector("#photoCameraBtn").onclick=()=>choose(true);
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render();};
  } else if(modal.type==="videoSource"){
    host.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="videoSourceTitle">
        <h2 id="videoSourceTitle">Send a Video</h2>
        <p>Choose where your video comes from.</p>
        <div class="modal-actions">
          <button class="modal-confirm" id="videoLibraryBtn">Photo Library</button>
          <button class="modal-confirm" id="videoCameraBtn">Camera</button>
          <button class="modal-cancel" id="modalCancel">Cancel</button>
        </div>
      </div>`;
    document.body.appendChild(host);
    const choose=capture=>{state.modal=null;host.remove();chooseAndSendAttachment("video","video/*",capture);};
    host.querySelector("#videoLibraryBtn").onclick=()=>choose(false);
    host.querySelector("#videoCameraBtn").onclick=()=>choose(true);
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render();};
  } else if(modal.type==="audioSource"){
    host.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="audioSourceTitle">
        <h2 id="audioSourceTitle">Send Audio</h2>
        <p>Record a new voice message or choose a saved audio file.</p>
        <div class="modal-actions">
          <button class="modal-confirm" id="audioRecordBtn">Record Audio</button>
          <button class="modal-confirm" id="audioFileBtn">Choose Audio File</button>
          <button class="modal-cancel" id="modalCancel">Cancel</button>
        </div>
      </div>`;
    document.body.appendChild(host);
    host.querySelector("#audioRecordBtn").onclick=()=>{state.modal={type:"audioRecorder"};host.remove();render();};
    host.querySelector("#audioFileBtn").onclick=()=>{state.modal=null;host.remove();chooseAndSendAttachment("audio","audio/*",false);};
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render();};
  } else if(modal.type==="audioRecorder"){
    host.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="audioRecorderTitle">
        <h2 id="audioRecorderTitle">Record Audio</h2>
        <p id="audioRecorderStatus">Ready to record from the microphone.</p>
        <div class="modal-actions">
          <button class="modal-confirm" id="audioStartBtn">Start Recording</button>
          <button class="modal-confirm" id="audioStopBtn" hidden>Stop &amp; Send</button>
          <button class="modal-cancel" id="modalCancel">Cancel</button>
        </div>
      </div>`;
    document.body.appendChild(host);
    const status=host.querySelector("#audioRecorderStatus"),startBtn=host.querySelector("#audioStartBtn"),stopBtn=host.querySelector("#audioStopBtn"),cancelBtn=host.querySelector("#modalCancel");
    let stream=null,recorder=null,chunks=[],discard=false;
    const stopTracks=()=>{for(const track of stream?.getTracks?.()||[])track.stop();stream=null;};
    const exitToSource=()=>{state.modal={type:"audioSource"};host.remove();render();};
    cancelBtn.onclick=()=>{discard=true;if(recorder&&recorder.state!=="inactive")recorder.stop();else stopTracks();state.modal=null;host.remove();render();};
    startBtn.onclick=async()=>{
      if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){alert("Audio recording is not available in this browser. Choose Audio File instead.");return exitToSource();}
      startBtn.disabled=true;status.textContent="Requesting microphone access…";
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
        const candidates=["audio/mp4","audio/webm;codecs=opus","audio/webm"];
        const mime=candidates.find(type=>MediaRecorder.isTypeSupported?.(type))||"";
        recorder=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
        chunks=[];discard=false;
        recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
        recorder.onerror=e=>{stopTracks();alert("Audio recording failed: "+(e.error?.message||"Recorder error"));if(host.isConnected)exitToSource();};
        recorder.onstop=async()=>{
          stopTracks();
          if(discard||!chunks.length)return;
          const reportedType=recorder.mimeType||mime||chunks[0]?.type||"audio/mp4";
          const type=String(reportedType).split(";",1)[0].trim().toLowerCase();
          const ext=type.includes("mp4")?"m4a":type.includes("ogg")?"ogg":"webm";
          const blob=new Blob(chunks,{type});
          const file=new File([blob],`fidunio-audio-${Date.now()}.${ext}`,{type,lastModified:Date.now()});
          state.modal=null;if(host.isConnected)host.remove();render();
          await sendSelectedAttachmentFile("audio",file);
        };
        recorder.start();status.textContent="Recording…";startBtn.hidden=true;stopBtn.hidden=false;
      }catch(err){stopTracks();startBtn.disabled=false;status.textContent="Microphone access was not started.";alert("Could not start audio recording: "+(err?.message||err));}
    };
    stopBtn.onclick=()=>{if(!recorder||recorder.state==="inactive")return;stopBtn.disabled=true;status.textContent="Finishing recording…";recorder.stop();};
  } else if(modal.type==="reactionDetails"){
    const conversation=state.conversations.find(row=>String(row.id)===String(modal.conversationId));
    const message=(state.messages[modal.conversationId]||[]).find(row=>String(row.id)===String(modal.messageId));
    const preview=pendingWebReactionPreviews.get(reactionPreviewKey(modal.conversationId,modal.messageId));
    const visible=preview?.uid===firebaseUser?.uid
      ?applyMessageReactionIntent(message?.reactions,preview.uid,preview.reaction,preview.intent)
      :message?.reactions;
    const authors=conversation?.cloudGroup&&message
      ?listMessageReactionAuthors(visible,modal.reaction,conversation.members,firebaseUser?.uid):[];
    if(!conversation?.cloudGroup||!authors.length){state.modal=null;return;}
    host.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="reactionDetailsTitle">
      <h2 id="reactionDetailsTitle">${esc(modal.reaction)} Reactions</h2>
      <p>Group members who added this reaction:</p>
      <ul class="reaction-authors-list">${authors.map(name=>`<li>${esc(name)}</li>`).join("")}</ul>
      <div class="modal-actions"><button class="modal-cancel" id="modalCancel" type="button">Close</button></div>
    </div>`;
    document.body.appendChild(host);
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render();};
  } else if(modal.type==="pendingMessage"){
    const message=state.messages[modal.conversationId]?.find(x=>String(x.id)===String(modal.messageId));
    const isPending=message&&["queued","sending","failed"].includes(message.state);
    const conversation=state.conversations.find(x=>String(x.id)===String(modal.conversationId));
    const canDeleteForEveryone=MESSAGE_DELETE_FOR_EVERYONE_ENABLED&&message?.mine&&!isPending&&["sent","delivered","read"].includes(message.state)&&!!(conversation?.cloud||conversation?.cloudGroup);
    const reactionPreview=pendingWebReactionPreviews.get(reactionPreviewKey(modal.conversationId,modal.messageId));
    // A committed transaction may precede its Firestore listener callback.
    // Permit the next tap against the committed, provisionally projected result;
    // block only while the previous transaction is still in flight.
    const canReact=(!!message&&!isPending&&["sent","delivered","read"].includes(message.state)&&!!(conversation?.cloud||conversation?.cloudGroup)&&message.authoritativeSource!==false)&&!directConversationBlockedByMe(conversation)&&(!reactionPreview||reactionPreview.committed);
    const canReply=!!conversation?.cloudGroup&&!!message&&!isPending&&["sent","delivered","read"].includes(message.state)&&message.authoritativeSource!==false&&!(Number(message.disappearAfterSeconds)>0);
    const pickerReactions=reactionPreview?.uid===firebaseUser?.uid
      ?applyMessageReactionIntent(message?.reactions,reactionPreview.uid,reactionPreview.reaction,reactionPreview.intent)
      :message?.reactions;
    const myReaction=firebaseUser?.uid&&pickerReactions?.[firebaseUser.uid]||"";
    const copyText=messageCopyText({...message,text:visibleEditText(displayedMessageText(conversation,message))});
    const canEdit=messageEditable(conversation,message);
    /* 1.1.93 (owner 26 Dec): in a group, your own message's menu says who has seen it, who has it, and who not yet. */
    const seenLines=(()=>{
      const rs=message?.mine&&conversation?.cloudGroup?message.receiptStates:null;
      if(!rs||!Object.keys(rs).length)return"";
      const nameOf=uid=>groupSenderDisplayName({senderUid:uid},conversation);
      const by=k=>Object.entries(rs).filter(([,v])=>v===k).map(([u])=>esc(nameOf(u)));
      const seen=by("read"),got=by("delivered"),notYet=by("sent");
      return`<div class="small-note msg-seen-by" style="margin:0 0 12px;line-height:1.5">${seen.length?`<div><strong>Seen by:</strong> ${seen.join(", ")}</div>`:""}${got.length?`<div><strong>Received, not seen yet:</strong> ${got.join(", ")}</div>`:""}${notYet.length?`<div><strong>Not received yet:</strong> ${notYet.join(", ")}</div>`:""}</div>`;
    })();
    const reactionButtons=canReact?MESSAGE_REACTION_CHOICES.map(reaction=>`<button class="message-reaction-btn ${myReaction===reaction?"selected":""}" type="button" data-reaction="${reaction}" aria-label="React ${reaction}" aria-pressed="${myReaction===reaction?"true":"false"}">${reaction}</button>`).join(""):"";
    host.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="pendingMessageTitle">
        <h2 id="pendingMessageTitle">Message actions</h2>
        <p>${isPending?"This message has not completed sending. Delete it and permanently stop future retries?":canReply?"Reply, react, or manage this message below.":"Choose a reaction, or manage this message below."}</p>
        ${seenLines}
        ${canReply||copyText||canEdit?`<div class="modal-actions" style="margin-bottom:12px">${canReply?'<button class="modal-confirm" id="modalReply">Reply</button>':""}${canEdit?'<button class="modal-confirm" id="modalEdit">Edit</button>':""}${copyText?'<button class="modal-confirm" id="modalCopy">Copy</button><button class="modal-confirm" id="modalSelectText">Select Text</button>':""}</div>`:""}
        ${canReact?`<section class="message-reaction-section" aria-label="React to message"><div class="message-reaction-title">React</div><div class="message-reaction-picker">${reactionButtons}</div><div class="small-note">Tap your selected reaction again to remove it.</div></section>`:""}
        <div class="modal-actions ${isPending?"":"message-delete-actions"} ${isPending?"":"message-delete-section"}">
          ${isPending?'<button class="modal-delete" id="modalDeletePending">Delete Message</button>':'<button class="modal-delete" id="modalDeleteForMe">Delete for Me</button>'}
          ${canDeleteForEveryone?'<button class="modal-delete" id="modalDeleteForEveryone">Delete for Everyone</button>':""}
          <button class="modal-cancel" id="modalCancel">Cancel</button>
        </div>
      </div>`;
    document.body.appendChild(host);
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render();};
    const perform=async(button,work)=>{
      button.disabled=true;
      try{
        await work();
        state.modal=null;host.remove();render();
      }
      catch(err){button.disabled=false;alert(err?.message||String(err));}
    };
    const copyBtn=host.querySelector("#modalCopy");if(copyBtn)copyBtn.onclick=async()=>{copyBtn.disabled=true;const ok=await copyTextToClipboard(copyText);copyBtn.textContent=ok?"Copied":"Could not copy";setTimeout(()=>{if(state.modal===modal){state.modal=null;host.remove();render();}},ok?700:1600);};
    /* Select Text (2026-11-24): the message alone in a box where the phone's own
     * marking works; Copy Selected / Done; closing returns to the same chat. */
    const selectBtn=host.querySelector("#modalSelectText");if(selectBtn)selectBtn.onclick=()=>{
      host.innerHTML=`
      <div class="modal select-text-modal" role="dialog" aria-modal="true" aria-labelledby="selectTextTitle">
        <h2 id="selectTextTitle">Select Text</h2>
        <p>Press on a word, drag the handles over the words you want, then tap Copy.</p>
        <textarea class="select-text-box" id="selectTextBox" readonly></textarea>
        <p class="small-note" id="selectTextMsg" role="status"></p>
        <div class="modal-actions"><button class="modal-confirm" id="selectTextCopy">Copy</button><button class="modal-cancel" id="modalCancel">Done</button></div>
      </div>`;
      const box=host.querySelector("#selectTextBox"),msg=host.querySelector("#selectTextMsg");
      box.value=copyText;
      const close=()=>{if(state.modal===modal){state.modal=null;host.remove();render();}};
      host.querySelector("#modalCancel").onclick=close;
      host.onclick=e=>{if(e.target===host)close();};
      host.querySelector("#selectTextCopy").onclick=async()=>{
        const a=box.selectionStart??0,b=box.selectionEnd??0;
        const part=b>a?copyText.slice(a,b):"";
        if(!part){msg.textContent="Mark some words first (press on a word, then drag the handles).";return;}
        const ok=await copyTextToClipboard(part);
        msg.textContent=ok?`Copied: "${part.length>60?part.slice(0,60)+"…":part}"`:"Could not copy.";
      };
    };
    const replyBtn=host.querySelector("#modalReply");if(replyBtn)replyBtn.onclick=()=>{state.modal=null;host.remove();beginGroupReply(conversation,message);};
    /* Edit own message (owner, 23 Dec): one large box with the text, Save / Cancel. */
    const editBtn=host.querySelector("#modalEdit");if(editBtn)editBtn.onclick=()=>{
      /* At the TOP of the screen, so the phone's keyboard (which comes up from the bottom) never covers Save
       * (iPhone simulator, 24 Dec: the keyboard hid the Save button of a bottom sheet). */
      host.classList.add("edit-message-host");
      host.innerHTML=`
      <div class="modal edit-message-modal" role="dialog" aria-modal="true" aria-labelledby="editMessageTitle">
        <h2 id="editMessageTitle">Edit message</h2>
        <textarea class="select-text-box edit-message-box" id="editMessageBox" maxlength="4000" aria-label="Message"></textarea>
        <p class="small-note" id="editMessageMsg" role="status"></p>
        <div class="modal-actions"><button class="modal-confirm" id="editMessageSave">Save</button><button class="modal-cancel" id="modalCancel">Cancel</button></div>
      </div>`;
      const box=host.querySelector("#editMessageBox"),msg=host.querySelector("#editMessageMsg"),save=host.querySelector("#editMessageSave");
      const shownText=displayedMessageText(conversation,message);
      box.value=shownText;setTimeout(()=>{try{box.focus();box.setSelectionRange(box.value.length,box.value.length);}catch{}},50);
      const close=()=>{if(state.modal===modal){state.modal=null;host.remove();render();}};
      host.querySelector("#modalCancel").onclick=close;
      save.onclick=async()=>{
        const next=box.value.trim();
        if(!next){msg.textContent="The message cannot be empty. To remove it, use Delete.";return;}
        if(next===shownText.trim()){close();return;}
        save.disabled=true;save.textContent="Saving…";msg.textContent="";
        try{await editMessageForApp(conversation,message,next);close();}
        catch(err){save.disabled=false;save.textContent="Save";msg.textContent="Not saved. "+(err?.message||"Check the connection and try again.");}
      };
    };
    host.querySelectorAll(".message-reaction-btn").forEach(button=>button.onclick=async()=>{
      if(button.disabled)return;
      button.disabled=true;
      const uid=String(firebaseUser?.uid||""),reaction=button.dataset.reaction;
      const intent=myReaction===reaction?"remove":"apply";
      const key=reactionPreviewKey(modal.conversationId,modal.messageId);
      const pending={uid,reaction,intent,committed:false};
      pendingWebReactionPreviews.set(key,pending);
      // Draw immediately, without waiting for the Firestore transaction.
      state.modal=null;host.remove();render({background:true});
      try{
        await setCloudMessageReaction(modal.conversationId,modal.messageId,conversation?.cloudGroup?"group":"direct",reaction,intent);
        if(pendingWebReactionPreviews.get(key)!==pending)return;
        pending.committed=true;
        reconcileWebReactionPreviews(modal.conversationId,state.messages[modal.conversationId]||[]);
        // Bound a lost-snapshot preview; never pretend it is server confirmed.
        setTimeout(()=>{
          if(pendingWebReactionPreviews.get(key)!==pending)return;
          pendingWebReactionPreviews.delete(key);
          if(state.route==="chat"&&String(state.selectedId)===String(modal.conversationId))render({background:true});
        },12000);
      }catch(err){
        if(pendingWebReactionPreviews.get(key)===pending)pendingWebReactionPreviews.delete(key);
        render({background:true});
        alert(err?.message||String(err));
      }
    });
    const pendingBtn=host.querySelector("#modalDeletePending");if(pendingBtn)pendingBtn.onclick=()=>perform(pendingBtn,()=>cancelPendingOutboxMessage(modal.messageId,modal.conversationId));
    const meBtn=host.querySelector("#modalDeleteForMe");if(meBtn)meBtn.onclick=()=>perform(meBtn,()=>deleteMessageForMe(modal.conversationId,modal.messageId));
    const everyoneBtn=host.querySelector("#modalDeleteForEveryone");if(everyoneBtn)everyoneBtn.onclick=()=>perform(everyoneBtn,async()=>{if(conversation?.cloudGroup)await deleteCloudGroupMessageForEveryone(modal.conversationId,modal.messageId);else await deleteCloudDirectMessageForEveryone(modal.conversationId,modal.messageId);await purgeLocalDisappearingMessageTraces(firebaseUser.uid,[modal.messageId]);});
  } else if(modal.type==="addMember"){
    host.innerHTML=`
      <div class="modal">
        <h2>Add Member</h2>
        <p>New members begin with access only from the time they join.</p>
        ${modal.loading?'<p class="small-note">Loading FIDUNIO users…</p><div class="modal-actions"><button class="modal-cancel" id="modalCancel">Cancel</button></div>':modal.error?`<p class="warning-note">${esc(modal.error)}</p><div class="modal-actions"><button class="modal-cancel" id="modalCancel">Cancel</button><button class="modal-confirm" id="modalRetry">Try Again</button></div>`:modal.options.length?`
          <div class="choice-list">
            ${modal.options.map(p=>`
              <label class="member-option">
                <div class="avatar">${initials(p.name)}</div>
                <div><strong>${esc(p.name)}</strong><div class="preview">No earlier history by default</div></div>
                <input type="radio" name="newMember" value="${p.id}" ${modal.selected===p.id?"checked":""}>
              </label>`).join("")}
          </div>
          <div class="modal-actions">
            <button class="modal-cancel" id="modalCancel">Cancel</button>
            <button class="modal-confirm" id="modalConfirm">Add Member</button>
          </div>`:
          `<p>No additional FIDUNIO accounts are available to add.</p><button class="secondary" id="modalCancel">Close</button>`}
      </div>`;
    document.body.appendChild(host);
    host.querySelectorAll('input[name="newMember"]').forEach(r=>r.onchange=()=>state.modal.selected=r.value);
    host.querySelector("#modalCancel").onclick=()=>{addMemberDirectoryRevision++;state.modal=null;host.remove();render()};
    const retry=host.querySelector("#modalRetry");if(retry)retry.onclick=()=>openAddMemberModal();
    const confirm=host.querySelector("#modalConfirm");
    if(confirm) confirm.onclick=async()=>{
      const modalNow=state.modal,p=modalNow?.options?.find(x=>String(x.id)===String(modalNow.selected)),c=currentConversation();
      if(!p||!c)return;
      confirm.disabled=true;
      try{await addGroupMemberForApp(c.id,p.id);state.modal=null;host.remove();render();}
      catch(err){firebaseError=plainSendProblem(err);confirm.disabled=false;alert(firebaseError);}
    };
  } else if(modal.type==="conversationActions"){
    const c=state.conversations.find(x=>String(x.id)===String(modal.conversationId));
    const archived=isConversationArchived(modal.conversationId);
    const isCloudGroup=!!c?.cloudGroup,canDelete=(!!c?.cloud&&!isCloudGroup)||(isCloudGroup&&String(c.ownerUid||"")===String(firebaseUser?.uid||""));
    host.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="conversationActionsTitle">
        <h2 id="conversationActionsTitle">Conversation actions</h2>
        <p><strong>${esc(c?.name||"Conversation")}</strong></p>
        <div class="modal-actions">
          <button class="secondary" id="archiveConversationBtn">${archived?"Unarchive":"Archive"}</button>
          ${canDelete?'<button class="modal-delete" id="deleteConversationBtn">Delete for Everyone</button>':isCloudGroup?'<p class="small-note">Only the group owner can permanently delete this group.</p>':""}
          <button class="modal-cancel" id="modalCancel">Cancel</button>
        </div>
        <p class="small-note">Archive hides a chat on this device only. Find it again under Archived.</p>
      </div>`;
    document.body.appendChild(host);
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render();};
    host.querySelector("#archiveConversationBtn").onclick=async()=>{state.modal=null;host.remove();await setConversationArchived(modal.conversationId,!archived);};
    const deleteButton=host.querySelector("#deleteConversationBtn");if(deleteButton)deleteButton.onclick=()=>{state.modal={type:"conversationDeleteConfirm",conversationId:c.id,conversationKind:isCloudGroup?"group":"direct",conversationName:c.name};host.remove();render();};
  } else if(modal.type==="conversationDeleteConfirm"){
    host.innerHTML=`
      <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="conversationDeleteTitle">
        <h2 id="conversationDeleteTitle">Permanently Delete Conversation?</h2>
        <p>This permanently deletes <strong>${esc(modal.conversationName||"this conversation")}</strong>, every message, receipt, shared-history copy, and attachment for every participant on every device.</p>
        <p class="warning-note">This cannot be undone. Type DELETE to confirm.</p>
        <label class="form-label" for="conversationDeletePhrase">Confirmation</label>
        <input class="text-input" id="conversationDeletePhrase" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="DELETE">
        <div class="modal-actions message-delete-actions"><button class="modal-delete" id="conversationDeleteConfirmBtn" disabled>Delete for Everyone</button><button class="modal-cancel" id="modalCancel">Cancel</button></div>
      </div>`;
    document.body.appendChild(host);
    const input=host.querySelector("#conversationDeletePhrase"),confirmButton=host.querySelector("#conversationDeleteConfirmBtn"),cancelButton=host.querySelector("#modalCancel");
    input.oninput=()=>{confirmButton.disabled=input.value.trim().toUpperCase()!=="DELETE";};
    cancelButton.onclick=()=>{state.modal=null;host.remove();render();};
    confirmButton.onclick=async()=>{
      confirmButton.disabled=true;cancelButton.disabled=true;input.disabled=true;confirmButton.textContent="Deleting…";
      state.modal=null;
      try{await deleteConversationForEveryone(modal.conversationId,modal.conversationKind);host.remove();render();alert("Conversation permanently deleted for everyone.");}
      catch(err){state.modal=modal;host.remove();render();alert(err?.message||String(err));}
    };
    setTimeout(()=>input.focus(),0);
  } else if(modal.type==="directChatInfo"){
    const c=state.conversations.find(x=>String(x.id)===String(modal.conversationId));
    host.innerHTML=`
      <div class="modal">
        <h2>Chat Info</h2>
        <p><strong>${esc(c?.name||"FIDUNIO contact")}</strong></p>
        <p class="small-note">One-to-one FIDUNIO conversation.</p>
        <div class="modal-actions"><button class="danger-btn" id="bulkDeleteSentBtn">Delete My Sent Messages</button><button class="secondary" id="modalCancel">Close</button></div>
      </div>`;
    document.body.appendChild(host);
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render()};
    host.querySelector("#bulkDeleteSentBtn").onclick=()=>{state.modal={type:"bulkDeleteSentConfirm",conversationId:modal.conversationId,messageKind:"direct",conversationName:c?.name||"this conversation"};host.remove();render();};
  } else if(modal.type==="bulkDeleteSentConfirm"){
    host.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="bulkDeleteSentTitle">
        <h2 id="bulkDeleteSentTitle">Delete My Sent Messages?</h2>
        <p>This permanently removes every message you sent in <strong>${esc(modal.conversationName||"this conversation")}</strong> for everyone, including its attachments. Messages sent by other people and unsent queued or failed messages are not deleted.</p>
        <p class="warning-note">This cannot be undone.</p>
        <div class="modal-actions message-delete-actions"><button class="modal-delete" id="bulkDeleteConfirmBtn">Delete My Sent Messages</button><button class="modal-cancel" id="modalCancel">Cancel</button></div>
      </div>`;
    document.body.appendChild(host);
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render();};
    const confirmButton=host.querySelector("#bulkDeleteConfirmBtn");confirmButton.onclick=async()=>{
      confirmButton.disabled=true;host.querySelector("#modalCancel").disabled=true;confirmButton.textContent="Deleting…";
      try{
        const count=await deleteMySentMessagesForEveryone(modal.conversationId,modal.messageKind,total=>{if(confirmButton.isConnected)confirmButton.textContent=`Deleting… ${total}`;});
        state.modal=null;host.remove();render();alert(count?`${count} sent message${count===1?"":"s"} deleted for everyone.`:"No sent messages were found.");
      }catch(err){confirmButton.disabled=false;host.querySelector("#modalCancel").disabled=false;confirmButton.textContent="Delete My Sent Messages";alert(err?.message||String(err));}
    };
  } else if(modal.type==="conversationSecurity"){
    const c=state.conversations.find(x=>String(x.id)===String(modal.conversationId));
    const peerUid=modal.peerUid || c?.peerUid || null;
    const trust=peerTrustRecord(peerUid);
    const status=peerTrustStatus(peerUid);
    const fp=trust?.observedFingerprint||"";
    let peerDevices=[];
    let devicesError="";
    host.innerHTML=`
      <div class="modal">
        <h2>Conversation Security</h2>
        <p><strong>${esc(c?.name||"FIDUNIO contact")}</strong></p>
        <p class="small-note">Compare this code with your contact in person or on a call.</p>
        <label class="form-label">Current public-key fingerprint</label>
        <div class="uid-box">${esc(fp?formatFingerprint(fp):"Key unavailable")}</div>
        <div class="permission-box">
          <div class="row-main">
            <strong>Status</strong>
            <span>${status==="verified"?"Verified on this device":
              status==="changed"?"COMPATIBILITY DEVICE KEY CHANGED — account E2EE sending is not paused":
              status==="changed-unverified"?"Key changed since first seen":
              status==="unverified"?"Not yet verified":"Key unavailable"}</span>
          </div>
          ${trust?.verifiedFingerprint && trust.verifiedFingerprint!==trust.observedFingerprint ? `
            <div class="row-main">
              <strong>Previously verified</strong>
              <span class="fingerprint-small">${esc(formatFingerprint(trust.verifiedFingerprint))}</span>
            </div>`:""}
        </div>
        <div id="peerDeviceSummary"><p class="small-note">Checking registered devices…</p></div>
        <p class="warning-note">This compatibility device-key verification is local to this installation and is separate from account-authoritative E2EE. It does not provide automatic QR/device linking.</p>
        <div class="modal-actions">
          <button class="modal-cancel" id="modalCancel">Close</button>
          ${fp && status!=="verified" ? '<button class="modal-confirm" id="verifyPeerBtn">Verify Current Device Key</button>' : ""}
        </div>
      </div>`;
    document.body.appendChild(host);
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render()};
    const verifyBtn=host.querySelector("#verifyPeerBtn");
    if(verifyBtn) verifyBtn.onclick=async()=>{
      await verifyCurrentPeerKey(peerUid);
      state.modal=null;
      host.remove();
      peerKeyCache.delete(peerUid);
      render();
      if(state.online) flushQueuedAfterAuthoritativeReconcile({notifyUser:true});
    };
    if(peerUid){
      getCloudUserDevices(peerUid).then(async rows=>{
        peerDevices=rows||[];
        const summary=host.querySelector("#peerDeviceSummary");
        if(!summary) return;
        const matches=[];
        for(const d of peerDevices){
          try{
            const dfp=d.fingerprint || await publicKeyFingerprint(d.publicJwk);
            if(dfp===fp) matches.push(d);
          }catch{}
        }
        summary.innerHTML=`<p class="small-note">Registered devices for this contact: ${peerDevices.length}${matches.length?` • Current compatibility key matches ${matches.length} registered device${matches.length===1?"":"s"}.`:""}</p>`;
      }).catch(err=>{
        devicesError=err?.message||String(err);
        const summary=host.querySelector("#peerDeviceSummary");
        if(summary) summary.innerHTML=`<p class="small-note">Could not read contact device registry: ${esc(devicesError)}</p>`;
      });
    }
  } else if(modal.type==="history"){
    const c=currentConversation();
    const member=c.members.find(m=>m.id===modal.memberId);
    host.innerHTML=`
      <div class="modal">
        <h2>History Access</h2>
        <p>${esc(member.name)} normally sees messages only from the time they joined. As admin, you can explicitly grant earlier history.</p>
        <div class="permission-box">
          <label class="radio-row"><input type="radio" name="history" value="beginning" ${modal.historyChoice==="beginning"?"checked":""}><span><strong>From beginning</strong><div class="small-note">Share all retained earlier history that is still available.</div></span></label>
          <label class="radio-row"><input type="radio" name="history" value="date" ${modal.historyChoice==="date"?"checked":""}><span><strong>From selected date</strong><div class="small-note">Only retained messages on or after this date are eligible.</div></span></label>
          <label class="form-label" for="historyDate">Selected date</label><input class="text-input" id="historyDate" type="date" value="${esc(modal.historyDate||"")}" ${modal.historyChoice==="date"?"":"disabled"}>
        </div>
        <div class="modal-actions">
          <button class="modal-cancel" id="modalCancel">Cancel</button>
          <button class="modal-confirm" id="modalConfirm">Grant Access</button>
        </div>
      </div>`;
    document.body.appendChild(host);
    host.querySelectorAll('input[name="history"]').forEach(r=>r.onchange=()=>{state.modal.historyChoice=r.value;const d=host.querySelector("#historyDate");if(d)d.disabled=r.value!=="date";});
    const historyDate=host.querySelector("#historyDate");if(historyDate)historyDate.onchange=()=>state.modal.historyDate=historyDate.value;
    host.querySelector("#modalCancel").onclick=()=>{state.modal=null;host.remove();render()};
    host.querySelector("#modalConfirm").onclick=async()=>{
      const modalNow=state.modal;if(!modalNow||modalNow.type!=="history")return;
      let boundary;if(modalNow.historyChoice==="beginning")boundary={kind:"beginning"};else{if(!modalNow.historyDate)return alert("Choose the first date to share.");const at=new Date(`${modalNow.historyDate}T00:00:00`);if(Number.isNaN(at.getTime()))return alert("Choose a valid date.");boundary={kind:"timestamp",at};}
      const confirmBtn=host.querySelector("#modalConfirm");confirmBtn.disabled=true;
      try{const result=await grantGroupHistoryForApp(c.id,member.id,boundary);state.modal=null;host.remove();alert(`Earlier history granted (${result.totalCopies} message${result.totalCopies===1?"":"s"}).`);render();}
      catch(err){firebaseError=plainSendProblem(err);confirmBtn.disabled=false;alert(firebaseError);}
    };
  }
  host.onclick=e=>{if(e.target===host){state.modal=null;host.remove();render()}};
}

function renderSettings(){
  app.innerHTML=`
    <main class="app-shell">
      ${shellTop("Settings",'<button class="back-btn" id="backBtn">‹</button>')}
      <section class="content settings">
        <div class="card help-settings" id="helpSettingsHost"><h2>HELP</h2></div>
        <div class="card" id="localSecurityCard"><h2>Privacy & Access</h2>
          ${(()=>{const security=getLocalSecurityStatus(),nativeIOS=isNativeIOSRuntime();return `
            <div class="row-main"><strong>FIDUNIO PIN</strong><span>${security.hasPin?"Configured":"Complete Security setup below"}${security.hasBiometric?" • Face ID or biometric enabled":""}</span></div>
            <label class="form-label" for="lockTimeoutSelect">Lock after inactivity</label>
            <select class="text-input" id="lockTimeoutSelect">${LOCK_TIMEOUTS.map(x=>`<option value="${x.value}" ${security.timeoutMs===x.value?"selected":""}>${esc(x.label)}</option>`).join("")}</select>
            ${security.hasPin?`
              <button class="secondary" id="${security.hasBiometric?"disableBiometricBtn":"enableBiometricBtn"}" style="margin-top:10px">${security.hasBiometric?"Disable Face ID or Biometric":"Enable Face ID or Biometric"}</button>
              <button class="secondary" id="lockNowBtn" style="margin-top:10px">Lock Now</button>
            `:'<p class="small-note">Create your one six-digit FIDUNIO PIN in the Security section.</p>'}
            <p class="small-note">${nativeIOS?"Face ID or Touch ID uses the native iOS security adapter. Your FIDUNIO PIN always remains available as fallback.":"Your PIN is never stored. Face ID or biometric unlock uses the secure capability provided by your browser and device."}</p>
            ${localSecurityMessage?`<p class="${localSecurityMessageIsError?"warning-note":"small-note"}">${esc(localSecurityMessage)}</p>`:""}
          `})()}
          ${settingRow("Notification message previews","previews")}
        </div>

        <div class="card">
          <h2>Text Size</h2>
          <div class="row-main">
            <strong>Reading size</strong>
            <span>Choose the text size used throughout Fidunio.</span>
          </div>
          <div class="text-size-options" role="group" aria-label="Text size">
            <button class="text-size-btn ${state.settings.textSize==="normal"?"active":""}" data-text-size="normal">A</button>
            <button class="text-size-btn ${state.settings.textSize==="large"?"active":""}" data-text-size="large">A+</button>
            <button class="text-size-btn ${state.settings.textSize==="xlarge"?"active":""}" data-text-size="xlarge">A++</button>
          </div>
          <p class="small-note">A standard, A+ large, A++ extra large.</p>
        </div>

        <div class="card">
          <h2>Appearance</h2>
          <div class="row-main">
            <strong>Day / Night display</strong>
            <span>Auto follows the device or browser appearance and updates when it changes.</span>
          </div>
          <div class="appearance-options">
            <button class="appearance-btn ${state.settings.appearance==="auto"?"active":""}" data-appearance="auto">Auto</button>
            <button class="appearance-btn ${state.settings.appearance==="light"?"active":""}" data-appearance="light">Light</button>
            <button class="appearance-btn ${state.settings.appearance==="dark"?"active":""}" data-appearance="dark">Dark</button>
          </div>
        </div>

        <div class="card"><h2>Data</h2>${settingRow("Large attachments on Wi-Fi only","wifiAttachments")}<p class="small-note">Attachments over 5 MB wait for Wi-Fi. If FIDUNIO cannot tell, it asks before sending.</p></div>

        <div class="card">
          <h2>Account</h2>
          ${!isFirebaseConfigured() ? `
            <p class="small-note"><strong>Not configured.</strong> Complete the current Firebase setup instructions, then verify the existing configured <code>firebase-config.js</code>.</p>
          ` : firebaseUser ? `
            <p class="small-note"><strong>Signed in:</strong> ${esc(firebaseUser.email||"Firebase user")}</p>
            <label class="form-label">Your FIDUNIO ID</label>
            <div class="uid-box">${esc(firebaseUser.uid)}</div>
            <button class="secondary" id="copyUidBtn">Copy FIDUNIO ID</button>
            <button class="danger-btn" id="firebaseSignOutBtn">Sign Out</button>
          ` : `
            <p class="small-note">Use two different email accounts for the two-device test.</p>
            <label class="form-label" for="fbName">Display name</label>
            <input class="text-input" id="fbName" maxlength="50" placeholder="Your display name" />
            <label class="form-label" for="fbEmail">Email</label>
            <input class="text-input" id="fbEmail" type="email" autocomplete="username" placeholder="name@example.com" />
            <label class="form-label" for="fbPassword">Password</label>
            <input class="text-input" id="fbPassword" type="password" autocomplete="current-password" placeholder="At least 6 characters" />
            <div class="auth-actions">
              <button class="primary" id="firebaseSignInBtn">Sign In</button>
              <button class="secondary" id="firebaseCreateBtn">Create Test Account</button>
            </div>
          `}
          ${firebaseError?`<p class="warning-note">${esc(firebaseError)}</p>`:""}
        </div>

        <div class="card">
          <h2>About</h2>
          <div class="about-box">
            <div class="about-brand"><img class="brand-logo small" src="fidunio-logo.png" alt="Fidunio logo"></div>
            <div class="brand">FIDUNIO</div>
            <div>Private Messaging</div>
            <div class="version">Version ${FIDUNIO_VERSION}</div>
          </div>
        </div>

        <div class="version-footer">Fidunio v${FIDUNIO_VERSION}</div>
      </section>
    </main>`;
  document.querySelector("#backBtn").onclick=()=>{state.route="messages";render()};
  document.querySelectorAll(".toggle").forEach(btn=>btn.onclick=()=>{
    const key=btn.dataset.key;state.settings[key]=!state.settings[key];persistSoon();render();
    if(key==="wifiAttachments")void resumePendingLargeAttachmentSend();
  });
  document.querySelectorAll(".appearance-btn").forEach(btn=>btn.onclick=()=>{
    state.settings.appearance=btn.dataset.appearance;
    render();
  });
  document.querySelectorAll(".text-size-btn").forEach(btn=>btn.onclick=()=>{
    state.settings.textSize=btn.dataset.textSize;
    render();
  });

  const timeoutSelect=document.querySelector("#lockTimeoutSelect");
  if(timeoutSelect)timeoutSelect.onchange=async()=>{
    timeoutSelect.disabled=true;
    try{await setLockTimeoutMs(Number(timeoutSelect.value));setLocalSecurityMessage("Inactivity lock updated.");render();}
    catch(err){setLocalSecurityMessage(err?.message||String(err),true);render();}
  };
  const setPinBtn=document.querySelector("#setLocalPinBtn");
  if(setPinBtn)setPinBtn.onclick=async()=>{
    const pin=document.querySelector("#newLocalPin").value,confirm=document.querySelector("#confirmLocalPin").value;
    if(pin!==confirm){setLocalSecurityMessage("PIN entries do not match.",true);render();return;}
    setPinBtn.disabled=true;setPinBtn.textContent="Setting…";
    try{await setLocalPin(pin);setLocalSecurityMessage("Local PIN is set on this installation.");render();}
    catch(err){setLocalSecurityMessage(err?.message||String(err),true);render();}
  };
  const changePinBtn=document.querySelector("#changeLocalPinBtn");
  if(changePinBtn)changePinBtn.onclick=async()=>{
    const current=document.querySelector("#currentLocalPin").value,next=document.querySelector("#replacementLocalPin").value,confirm=document.querySelector("#replacementLocalPin2").value;
    if(next!==confirm){setLocalSecurityMessage("New PIN entries do not match.",true);render();return;}
    changePinBtn.disabled=true;changePinBtn.textContent="Changing…";
    try{await changeLocalPin(current,next);setLocalSecurityMessage("Local PIN changed.");render();}
    catch(err){setLocalSecurityMessage(err?.message||String(err),true);render();}
  };
  const removePinBtn=document.querySelector("#removeLocalPinBtn");
  if(removePinBtn)removePinBtn.onclick=async()=>{
    const current=document.querySelector("#currentLocalPin").value;
    try{await removeLocalPin(current);setLocalSecurityMessage("Local PIN and device unlock removed.");render();}
    catch(err){setLocalSecurityMessage(err?.message||String(err),true);render();}
  };
  const enableBiometricBtn=document.querySelector("#enableBiometricBtn");
  if(enableBiometricBtn)enableBiometricBtn.onclick=async()=>{
    enableBiometricBtn.disabled=true;enableBiometricBtn.textContent="Waiting for Face ID or biometric…";
    try{await enrollBiometric();setLocalSecurityMessage("Face ID or biometric unlock enabled.");render();}
    catch(err){setLocalSecurityMessage(err?.message||String(err),true);render();}
  };
  const disableBiometricBtn=document.querySelector("#disableBiometricBtn");
  if(disableBiometricBtn)disableBiometricBtn.onclick=async()=>{
    disableBiometricBtn.disabled=true;
    try{await disableBiometric();setLocalSecurityMessage("Face ID or biometric unlock disabled. PIN remains available.");render();}
    catch(err){setLocalSecurityMessage(err?.message||String(err),true);render();}
  };
  const lockNowBtn=document.querySelector("#lockNowBtn");
  if(lockNowBtn)lockNowBtn.onclick=()=>lockLocalApp("manual");

  const signInBtn=document.querySelector("#firebaseSignInBtn");
  if(signInBtn) signInBtn.onclick=async()=>{
    const email=document.querySelector("#fbEmail").value.trim();
    const password=document.querySelector("#fbPassword").value;
    firebaseError="";
    signInBtn.disabled=true;signInBtn.textContent="Signing in…";
    try{ await signInFidunio(email,password); }
    catch(err){firebaseError=plainSendProblem(err);render();}
  };
  const createBtn=document.querySelector("#firebaseCreateBtn");
  if(createBtn) createBtn.onclick=async()=>{
    const displayName=document.querySelector("#fbName").value.trim();
    const email=document.querySelector("#fbEmail").value.trim();
    const password=document.querySelector("#fbPassword").value;
    if(!displayName) return alert("Enter a display name.");
    firebaseError="";
    createBtn.disabled=true;createBtn.textContent="Creating…";
    try{ await createFidunioAccount(email,password,displayName); }
    catch(err){firebaseError=plainSendProblem(err);render();}
  };
  const signOutBtn=document.querySelector("#firebaseSignOutBtn");
  if(signOutBtn) signOutBtn.onclick=async()=>{signOutBtn.disabled=true;try{await signOutWithNotificationCleanup();firebaseError="";render();}catch(err){signOutBtn.disabled=false;if(!signOutWasCancelled(err))alert(err?.message||String(err));}};
  const copyBtn=document.querySelector("#copyUidBtn");
  if(copyBtn) copyBtn.onclick=async()=>{
    try{await navigator.clipboard.writeText(firebaseUser.uid);copyBtn.textContent="Copied";}catch{alert(firebaseUser.uid);}
  };
  mountSettingsLifecycle({accountVaultOwner});
  void helpOwner.mountSettingsCard(document.querySelector("#helpSettingsHost"));
}
function settingRow(label,key){
  return `<div class="row"><span>${esc(label)}</span><button class="toggle ${state.settings[key]?"on":""}" data-key="${key}" aria-label="${esc(label)}"></button></div>`;
}


const appearanceMedia=window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
if(appearanceMedia){
  const followSystemAppearance=()=>{
    if(state.settings.appearance==="auto") render();
  };
  if(typeof appearanceMedia.addEventListener==="function")appearanceMedia.addEventListener("change",followSystemAppearance);
  else appearanceMedia.addListener?.(followSystemAppearance);
}
subscribePlatformBackgroundMessages(data=>{
  if(data?.type===FIDUNIO_HELP_ROUTE_MESSAGE){
    const help=normalizeHelpRoute({type:"help-alert",alertId:data.alertId});
    if(help){pendingHelpAlertId=help.alertId;void requestAppActivation("help-notification");}
    return;
  }
  if(data?.type!==FIDUNIO_NOTIFICATION_ROUTE_MESSAGE)return;
  const route=normalizeNotificationRoute(data?.route);if(!route)return;
  pendingNotificationRoute=route;void requestAppActivation("background-message");
});
export const FIDUNIO_APP_READY=initApp();
