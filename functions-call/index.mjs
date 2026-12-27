/* FIDUNIO voice calls — its own Functions codebase ("call"), deployed alone with
 *   firebase deploy --only functions:call
 * so it can never change or remove the existing message, HELP, recovery or notification functions.
 * Secrets (set once by the owner's Cloud Shell script, never in the app or the repository):
 *   FIDUNIO_APNS_KEY (the Apple push key file), FIDUNIO_APNS_KEY_ID, FIDUNIO_CF_TURN_KEY_ID, FIDUNIO_CF_TURN_KEY_TOKEN */
import {initializeApp,getApps} from "firebase-admin/app";
import {getFirestore,FieldValue} from "firebase-admin/firestore";
import {getMessaging} from "firebase-admin/messaging";
import {getFunctions} from "firebase-admin/functions";
import {onDocumentCreated,onDocumentUpdated} from "firebase-functions/v2/firestore";
import {onCall,HttpsError} from "firebase-functions/v2/https";
import {onTaskDispatched} from "firebase-functions/v2/tasks";
import {defineSecret} from "firebase-functions/params";
import {createCallCore,CALL_RING_TIMEOUT_SECONDS} from "./call-core.mjs";
import {createCallPush} from "./call-push.mjs";
import {relayIceServers,RELAY_PASS_SECONDS,STUN} from "./call-ice.mjs";
import {createRelayMeter,METER_LIMIT_BYTES} from "./call-meter.mjs";
import {createMeterFirestoreStore} from "./call-meter-firestore.mjs";
import {createCallFirestoreRepo} from "./call-firestore-admin.mjs";

if(!getApps().length)initializeApp();
const APNS_KEY=defineSecret("FIDUNIO_APNS_KEY");
const APNS_KEY_ID=defineSecret("FIDUNIO_APNS_KEY_ID");
const CF_KEY_ID=defineSecret("FIDUNIO_CF_TURN_KEY_ID");
const CF_KEY_TOKEN=defineSecret("FIDUNIO_CF_TURN_KEY_TOKEN");
const TEAM_ID="VXMLKHF72B";
const SERVICE_ACCOUNT="fidunio-notification@fidunio-fef13.iam.gserviceaccount.com";
const db=getFirestore();
const push=createCallPush({messaging:getMessaging(),getApnsKey:()=>({keyId:APNS_KEY_ID.value().trim(),teamId:TEAM_ID,keyPem:APNS_KEY.value()})});
const meter=createRelayMeter({store:createMeterFirestoreStore({db,FieldValue}),passSeconds:RELAY_PASS_SECONDS,limit:METER_LIMIT_BYTES});
/* The ring timer: one Cloud Tasks run per call, CALL_RING_TIMEOUT_SECONDS after it rang (free up to 1 million a month). */
const schedule=callId=>getFunctions().taskQueue("locations/us-central1/functions/callRingTimeoutV1")
  .enqueue({callId},{scheduleDelaySeconds:CALL_RING_TIMEOUT_SECONDS,dispatchDeadlineSeconds:60});
const core=createCallCore({repo:createCallFirestoreRepo({db,FieldValue}),push,schedule});
const base={region:"us-central1",serviceAccount:SERVICE_ACCOUNT,timeoutSeconds:30,memory:"256MiB",maxInstances:10};

export const callCreatedV1=onDocumentCreated({...base,secrets:[APNS_KEY,APNS_KEY_ID],document:"calls/{callId}",retry:false},
  async e=>{const call=e.data?.data();
    await meter.callCreated({callId:e.params.callId,callerUid:call?.callerUid});
    return core.callCreated({callId:e.params.callId,call});});
export const callUpdatedV1=onDocumentUpdated({...base,secrets:[APNS_KEY,APNS_KEY_ID],document:"calls/{callId}",retry:false},
  async e=>{const before=e.data?.before?.data(),after=e.data?.after?.data();
    if(before&&after&&before.state!=="ended"&&after.state==="ended")
      await meter.callEnded({callId:e.params.callId,endedAtMs:after.endedAt?.toMillis?.()||Date.now()});
    return core.callUpdated({callId:e.params.callId,before,after});});
export const callIceServersV1=onCall({...base,secrets:[CF_KEY_ID,CF_KEY_TOKEN],enforceAppCheck:false},async req=>{
  const uid=req.auth?.uid;
  if(!uid)throw new HttpsError("unauthenticated","Sign in first.");
  const callId=String(req.data?.callId||"");
  if(!await core.mayGetRelay({uid,callId}))throw new HttpsError("permission-denied","This call has ended.");
  /* The 900 GB stop: the pass is booked first; no booking, no relay (the call still tries phone to phone). */
  const call=callId?await db.doc(`calls/${callId}`).get().then(s=>s.exists?s.data():null):null;
  if(!await meter.book({uid,callId,memberCount:Array.isArray(call?.memberUids)?call.memberUids.length:2}))
    return{iceServers:[STUN],relay:false,relayStopped:true};
  return relayIceServers({keyId:CF_KEY_ID.value().trim(),keyToken:CF_KEY_TOKEN.value().trim()});
});
export const callRingTimeoutV1=onTaskDispatched({...base,retryConfig:{maxAttempts:3,minBackoffSeconds:10},rateLimits:{maxConcurrentDispatches:20}},
  req=>core.ringTimeout({callId:String(req.data?.callId||"")}));
