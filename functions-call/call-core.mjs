/*
 * FIDUNIO voice calls — server core (pure logic, no Firebase imports; tested with fakes).
 * Owner-approved plan CALLS-PLAN.md (26 Dec 2026).
 *
 * The server decides who may ring whom (App Design Guideline: logic on the server).
 * It never sees what is said: the call's connection details travel end-to-end encrypted
 * between the phones, and the sound is encrypted phone to phone.
 *
 * calls/{callId}: {kind:"direct", conversationId, callerUid, memberUids:[caller, callee],
 *   state:"ringing"|"active"|"ended", parts:{uid:"ringing"|"joined"|"declined"|"left"|"missed"},
 *   endReason, createdAt, ...server fields}
 */
export const CALL_RING_MS=45*1000;            /* ring time before "Missed call" */
export const CALL_STALE_MS=2*60*1000;         /* a ringing call older than this is dead (its phone went away) */
export const CALL_ACTIVE_STALE_MS=6*60*60*1000;/* an "active" call older than this is dead */
export const CALL_MAX_MEMBERS=2;              /* Step 1: one-to-one. Step 2 raises this to 6. */
export const CALL_VERSION=1;                  /* a device that can take calls registers callVersion >= 1 */
const ID=/^[A-Za-z0-9_-]{1,128}$/;
const OPEN=new Set(["ringing","active"]);

export function cleanName(value){const s=String(value||"").replace(/[\u0000-\u001f]/g,"").trim();return s&&s.length<=80?s:"A FIDUNIO member";}
export function members(call){
  const list=Array.isArray(call?.memberUids)?call.memberUids.map(String):[];
  return list.length===new Set(list).size?list:[];
}
export function callees(call){return members(call).filter(uid=>uid!==String(call?.callerUid||""));}
export function toMs(t){
  if(!t)return 0;
  if(typeof t==="number")return t;
  if(typeof t.toMillis==="function")return t.toMillis();
  if(t instanceof Date)return t.getTime();
  return 0;
}
/* A call still holds its people only while it is open and not stale. */
export function callIsLive(call,nowMs){
  if(!OPEN.has(call?.state))return false;
  const age=nowMs-toMs(call.createdAt);
  return call.state==="ringing"?age<CALL_STALE_MS:age<CALL_ACTIVE_STALE_MS;
}
/* Basic shape check of a new call (the Firestore rules check the same; this is the second lock). */
export function validNewCall(call){
  if(!call||call.kind!=="direct"||call.state!=="ringing")return false;
  const m=members(call);
  if(m.length<2||m.length>CALL_MAX_MEMBERS||!m.every(uid=>ID.test(uid)))return false;
  if(!m.includes(String(call.callerUid))||!ID.test(String(call.conversationId||"")))return false;
  const parts=call.parts&&typeof call.parts==="object"?call.parts:{};
  if(parts[call.callerUid]!=="joined")return false;
  return callees(call).every(uid=>parts[uid]==="ringing");
}

export const CALL_RING_TIMEOUT_SECONDS=47;     /* the server ends a call nobody answered (same time the phones use) */

/* schedule(callId) is optional: it asks for ringTimeout(callId) to run CALL_RING_TIMEOUT_SECONDS later. */
export function createCallCore({repo,push,schedule=null,nowMs=()=>Date.now(),logger=console}={}){
  for(const fn of ["getConversation","isBlocked","getDisplayName","listCallDevices","listOpenCallsFor","endCall","markNotified","removeCallDevice","getCall","isActiveUser"])
    if(typeof repo?.[fn]!=="function")throw new Error("Call repository is incomplete: "+fn);
  if(typeof push?.ring!=="function"||typeof push?.cancel!=="function")throw new Error("Call push sender is required.");

  /* New call: check it, then ring the other person's phones. Never waits or idles. */
  async function callCreated({callId,call}){
    if(!ID.test(String(callId||"")))return{ok:false,reason:"bad-id"};
    if(!validNewCall(call)){await repo.endCall(callId,"failed",{expect:"ringing"});return{ok:false,reason:"invalid"};}
    const caller=String(call.callerUid);
    const conv=await repo.getConversation(call.conversationId);
    const convMembers=Array.isArray(conv?.members)?conv.members.map(String):[];
    if(!conv||conv.type!=="direct"||convMembers.length!==2||!members(call).every(uid=>convMembers.includes(uid))||conv.deletionState){
      await repo.endCall(callId,"failed",{expect:"ringing"});return{ok:false,reason:"not-a-chat"};
    }
    for(const uid of callees(call)){
      if(await repo.isBlocked(uid,caller)||await repo.isBlocked(caller,uid)){await repo.endCall(callId,"blocked",{expect:"ringing"});return{ok:false,reason:"blocked"};}
    }
    /* Busy: the other person is already on a live call. Dead calls (their phone went away) are closed first. */
    const now=nowMs();
    for(const uid of callees(call)){
      const open=await repo.listOpenCallsFor(uid);
      let busy=false;
      for(const row of open){
        if(row.id===callId)continue;
        if(callIsLive(row.call,now))busy=true;
        else await repo.endCall(row.id,row.call?.state==="active"?"hangup":"missed",{expect:row.call?.state});
      }
      if(busy){await repo.endCall(callId,"busy",{expect:"ringing"});return{ok:false,reason:"busy"};}
    }
    /* Old app on the other side: nothing can ring. */
    const name=cleanName(await repo.getDisplayName(caller));
    let devices=0,sent=0,failed=0;
    for(const uid of callees(call)){
      const list=(await repo.listCallDevices(uid)).filter(d=>Number(d.callVersion||0)>=CALL_VERSION);
      devices+=list.length;
      if(!list.length)continue;
      const r=await push.ring({uid,devices:list,data:{callId,callerName:name,conversationId:String(call.conversationId)}});
      sent+=r.sent;failed+=r.failed;
      for(const bad of r.badDevices||[])await repo.removeCallDevice(uid,bad);
    }
    if(!devices){await repo.endCall(callId,"old-version",{expect:"ringing"});return{ok:false,reason:"old-version"};}
    await repo.markNotified(callId,{ringSent:sent,ringFailed:failed});
    logger.info?.("FIDUNIO call rang",{callId,sent,failed});
    /* Nobody answers: the server ends the call after the ring time ("No answer" / "Missed call").
     * If the timer cannot be set, the phones' own ring time still applies (never blocks the call). */
    let timer=false;
    if(typeof schedule==="function"){
      try{await schedule(callId);timer=true;}
      catch(error){logger.warn?.("FIDUNIO call ring timer could not be set",{callId,error:String(error?.message||error)});}
    }
    return{ok:true,sent,failed,timer};
  }

  /* The ring time is over: a call still ringing is ended as missed. A call answered, declined or
   * ended meanwhile is left alone (endCall only changes a call that is still "ringing"). */
  async function ringTimeout({callId}){
    if(!ID.test(String(callId||"")))return{ok:false,reason:"bad-id"};
    const call=await repo.getCall(callId);
    if(!call){logger.info?.("FIDUNIO call ring timeout: no such call",{callId});return{ok:true,ended:false,reason:"not-found"};}
    if(call.state!=="ringing"){logger.info?.("FIDUNIO call ring timeout: already "+call.state,{callId});return{ok:true,ended:false,reason:call.state};}
    const ended=await repo.endCall(callId,"missed",{expect:"ringing"});
    logger.info?.("FIDUNIO call ring timeout: ended as missed",{callId,ended});
    return{ok:true,ended:!!ended,reason:"missed"};
  }

  /* A call ended while others' phones were still ringing: tell those phones to stop. */
  async function callUpdated({callId,before,after}){
    if(!before||!after)return{ok:true,cancelled:0};
    if(before.state==="ended"||after.state!=="ended")return{ok:true,cancelled:0};
    const parts=before.parts&&typeof before.parts==="object"?before.parts:{};
    const stillRinging=callees(before).filter(uid=>parts[uid]==="ringing");
    let cancelled=0;
    for(const uid of stillRinging){
      const list=(await repo.listCallDevices(uid)).filter(d=>Number(d.callVersion||0)>=CALL_VERSION);
      if(!list.length)continue;
      const r=await push.cancel({uid,devices:list,data:{callId,reason:String(after.endReason||"ended")}});
      cancelled+=r.sent;
    }
    return{ok:true,cancelled};
  }

  /* Relay pass: for an active FIDUNIO member starting a call (the pass is needed before the call exists),
   * or for a person on a live call. */
  async function mayGetRelay({uid,callId}){
    if(!ID.test(String(uid||"")))return false;
    if(!callId)return await repo.isActiveUser(uid);
    if(!ID.test(String(callId)))return false;
    const call=await repo.getCall(callId);
    return !!call&&members(call).includes(uid)&&callIsLive(call,nowMs());
  }

  return Object.freeze({callCreated,callUpdated,mayGetRelay,ringTimeout});
}
