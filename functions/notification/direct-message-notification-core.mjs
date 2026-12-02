export const FIDUNIO_NOTIFICATION_TITLE="FIDUNIO";
export const FIDUNIO_NOTIFICATION_BODY="New message";
const INVALID_TOKEN_CODES=new Set(["messaging/registration-token-not-registered","messaging/invalid-registration-token"]);

function boundedId(value,label,max=256){
  const text=String(value||"").trim();
  if(!text||text.length>max)throw new Error(`${label} is invalid.`);
  return text;
}

function normalizedMembers(value){
  return Array.isArray(value)?[...new Set(value.map(x=>String(x||"").trim()).filter(Boolean))]:[];
}

function senderBody(name){
  const safe=String(name||"").trim();
  return safe&&safe.length<=80?`New message from ${safe}`:FIDUNIO_NOTIFICATION_BODY;
}

export function deriveDirectRecipientUid({conversation,message}={}){
  const members=normalizedMembers(conversation?.members);
  const senderUid=String(message?.senderUid||"").trim();
  if(conversation?.type!=="direct"||members.length!==2||!senderUid||!members.includes(senderUid))throw new Error("Direct notification authority is invalid.");
  return members.find(uid=>uid!==senderUid)||"";
}

/* HELP (owner, 2 Dec 2026): while a HELP is open, its people get ONLY the HELP notification.
 * A regular notification for the HELP chat opened the regular chat instead of the red HELP
 * screen. Suppressed when sender and recipient both belong to the same open HELP (the person
 * who asked plus their HELP contacts), for the direct chat between them or for that person's
 * HELP group ("HELP — <name>", owned by the person who asked). The message itself is delivered;
 * only its regular notification is not sent. */
export const HELP_GROUP_PREFIX="HELP — ";
export function helpSuppressesNotification({alerts,senderUid,recipientUid,group=null}={}){
  const s=String(senderUid||""),r=String(recipientUid||"");
  if(!s||!r||!Array.isArray(alerts))return false;
  return alerts.some(a=>{
    if(a?.state!=="open")return false;
    const owner=String(a.senderUid||"");
    const people=new Set([owner,...(Array.isArray(a.helperUids)?a.helperUids.map(String):[])]);
    if(!owner||!people.has(s)||!people.has(r))return false;
    if(!group)return true;
    return String(group.ownerUid||"")===owner&&String(group.name||"").startsWith(HELP_GROUP_PREFIX);
  });
}
/* Open HELP alerts, or [] when they cannot be read (then the regular notification is sent:
 * an extra notification is safer than a missing one). */
export async function readOpenHelpAlerts(repo,logger=console){
  if(typeof repo?.openHelpAlerts!=="function")return[];
  try{const rows=await repo.openHelpAlerts();return Array.isArray(rows)?rows:[];}
  catch(error){logger.warn?.("FIDUNIO HELP check for notification failed; sending normally",{error:String(error?.message||error)});return[];}
}

export function isInvalidNotificationTokenError(error){
  return INVALID_TOKEN_CODES.has(String(error?.code||""));
}

export function createDirectMessageNotificationCore({conversationRepo,profileRepo,deviceRepo,blockRepo,messaging,admDelivery=null,logger=console}={}){
  if(typeof conversationRepo?.get!=="function"||typeof profileRepo?.getDisplayName!=="function"||typeof deviceRepo?.listActive!=="function"||typeof deviceRepo?.deleteIfTokenMatches!=="function"||typeof blockRepo?.isBlockedEitherDirection!=="function"||typeof messaging?.sendEachForMulticast!=="function")throw new Error("Direct notification core dependencies are incomplete.");
  return Object.freeze({async handleCreatedMessage({conversationId,messageId,message}={}){
    conversationId=boundedId(conversationId,"Conversation ID");
    messageId=boundedId(messageId,"Message ID");
    if(!message||typeof message!=="object")throw new Error("Accepted message snapshot is required.");
    const conversation=await conversationRepo.get(conversationId);
    if(!conversation)return{status:"conversation-missing",sent:0,failed:0,pruned:0};
    const recipientUid=deriveDirectRecipientUid({conversation,message});
    const senderUid=String(message.senderUid||"").trim();
    if(await blockRepo.isBlockedEitherDirection(senderUid,recipientUid))return{status:"blocked",recipientUid,sent:0,failed:0,pruned:0};
    if(helpSuppressesNotification({alerts:await readOpenHelpAlerts(conversationRepo,logger),senderUid,recipientUid}))return{status:"help-open",recipientUid,sent:0,failed:0,pruned:0};
    const devices=(await deviceRepo.listActive(recipientUid)).filter(row=>row?.enabled===true&&typeof row?.fcmToken==="string"&&row.fcmToken.length>=20);
    if(!devices.length)return{status:"no-active-installations",recipientUid,sent:0,failed:0,pruned:0};
    const senderDisplayName=await profileRepo.getDisplayName(senderUid);
    let sent=0;
    let failed=0;
    const stale=[];
    async function sendBatch(batch,notificationBody){
      if(!batch.length)return;
      const result=await messaging.sendEachForMulticast({
        tokens:batch.map(row=>row.fcmToken),
        data:{type:"direct-message",conversationId,messageId,notificationBody},
        // 30 Nov 2026 (owner): Google Android phones show the notification (it was data-only, so nothing showed).
        webpush:{headers:{Urgency:"high"}},
        android:{priority:"high",notification:{title:"FIDUNIO",body:notificationBody}},
        apns:{headers:{"apns-priority":"10"},payload:{aps:{alert:{title:FIDUNIO_NOTIFICATION_TITLE,body:notificationBody},sound:"default"}}}
      });
      const responses=Array.isArray(result?.responses)?result.responses:[];
      for(let i=0;i<responses.length;i++){
        if(responses[i]?.success!==true&&isInvalidNotificationTokenError(responses[i]?.error))stale.push(batch[i]);
      }
      sent+=Number(result?.successCount||responses.filter(x=>x?.success===true).length||0);
      failed+=Number(result?.failureCount||responses.filter(x=>x?.success!==true).length||0);
    }
    const fcmDevices=devices.filter(row=>row.platform!=="android-adm");
    const admDevices=devices.filter(row=>row.platform==="android-adm");
    await sendBatch(fcmDevices.filter(row=>row.showSenderName!==true),FIDUNIO_NOTIFICATION_BODY);
    await sendBatch(fcmDevices.filter(row=>row.showSenderName===true),senderBody(senderDisplayName));
    // An Amazon token MUST NEVER be handed to Firebase Messaging.
    for(const row of admDevices){
      if(typeof admDelivery?.send!=="function"){
        failed++;
        logger.warn?.("FIDUNIO ADM delivery unavailable; no FCM fallback",{
          recipientUid,installationId:row.installationId});
        continue;
      }
      try{
        const result=await admDelivery.send({token:row.fcmToken,
          data:{type:"direct-message",conversationId,messageId,
            notificationBody:row.showSenderName===true?senderBody(senderDisplayName):FIDUNIO_NOTIFICATION_BODY}});
        if(result?.success===true)sent++;
        else{failed++;if(result?.invalid===true)stale.push(row);}
      }catch(error){
        failed++;
        logger.warn?.("FIDUNIO ADM send failed",{
          recipientUid,installationId:row.installationId,error:String(error?.message||error)});
      }
    }
    await Promise.all(stale.filter(Boolean).map(row=>deviceRepo.deleteIfTokenMatches(recipientUid,row.installationId,row.fcmToken)));
    if(failed>stale.length)logger.warn?.("FIDUNIO direct notification partial failure",{conversationId,messageId,recipientUid,failed,pruned:stale.length});
    return{status:"sent",recipientUid,sent,failed,pruned:stale.length};
  }});
}
