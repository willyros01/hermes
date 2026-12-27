/*
 * FIDUNIO relay meter — the hard stop that keeps Cloudflare's relay at $0 (owner decision, 27 Dec 2026).
 *
 * Cloudflare's relay is free up to 1,000 GB a month. FIDUNIO counts its own use, the worst way:
 *  - every relay pass is counted as if the call went fully through the relay,
 *  - at a voice rate about twice what FIDUNIO's calls really use,
 *  - for both directions, in and out of the relay.
 * When a pass is handed out, its full 2-hour worth is booked at once (in one database commit).
 * When the call ends, the booking is corrected to the call's real length (still counted the worst way).
 * A pass whose call never reports an end keeps its full booking.
 *
 * The stop: if any 31 days in a row would go over 900 GB, no relay pass is handed out
 * (calls still try phone to phone). Cloudflare's billing month may not start on the 1st,
 * so a rolling 31 days means no billing month can ever pass 900 GB.
 */
export const METER_LIMIT_BYTES=900e9;
export const METER_WINDOW_DAYS=31;
/* 100 kbit/s per voice stream (FIDUNIO's voice is about 50), x2 directions, x2 (into and out of the relay) */
export const METER_BYTES_PER_SECOND_PER_PEER=Math.ceil(100_000*2*2/8);
export const METER_LINK_MS=5*60*1000;   /* a pass taken just before a call is created belongs to that call */

export function dayId(ms){return new Date(ms).toISOString().slice(0,10);}
/* The day ids of the window that ends today (UTC), newest first. */
export function windowDays(nowMs,days=METER_WINDOW_DAYS){
  const out=[];const d=new Date(dayId(nowMs)+"T00:00:00Z").getTime();
  for(let i=0;i<days;i++)out.push(dayId(d-i*86400000));
  return out;
}
export function peersOf(memberCount){return Math.max(1,Math.floor(Number(memberCount)||2)-1);}
export function bookingFor({seconds,memberCount}){
  return Math.ceil(Math.max(0,seconds)*METER_BYTES_PER_SECOND_PER_PEER*peersOf(memberCount));
}

/*
 * store (Firestore in production, a fake in tests) must give:
 *   reserve({pass, days, limit}) -> {ok, used}   one commit: read the window's day totals, and only if
 *        used + pass.bookedBytes <= limit, create the pass and add it to its day's total
 *   linkUnclaimed({uid, callId, sinceMs}) -> number
 *   settleCall({callId, endedAtMs, bytesFor}) -> number   one commit per pass: set its real booking,
 *        and move its day's total by the difference; a pass is settled once only
 */
export function createRelayMeter({store,nowMs=()=>Date.now(),passSeconds,limit=METER_LIMIT_BYTES,logger=console}){
  for(const fn of ["reserve","linkUnclaimed","settleCall"])if(typeof store?.[fn]!=="function")throw new Error("Relay meter store is incomplete: "+fn);
  if(!(passSeconds>0))throw new Error("Relay meter needs the pass length.");

  /* true = a relay pass may be handed out (and is now booked). Any doubt = no relay. */
  async function book({uid,callId,memberCount}){
    const now=nowMs();
    const pass={id:`${now}-${uid}-${Math.random().toString(36).slice(2,10)}`,uid:String(uid),callId:String(callId||""),
      issuedAtMs:now,day:dayId(now),memberCount:Math.max(2,Number(memberCount)||2),
      bookedBytes:bookingFor({seconds:passSeconds,memberCount}),settled:false};
    try{
      const r=await store.reserve({pass,days:windowDays(now),limit});
      if(!r?.ok)logger.warn?.("FIDUNIO relay stop reached: no relay pass",{used:r?.used,limit});
      return !!r?.ok;
    }catch(error){
      logger.warn?.("FIDUNIO relay meter could not book; no relay pass",{error:String(error?.message||error)});
      return false;
    }
  }
  /* A new call: the caller's pass taken just before it belongs to it, so its booking is corrected at the end. */
  async function callCreated({callId,callerUid}){
    try{return await store.linkUnclaimed({uid:String(callerUid),callId:String(callId),sinceMs:nowMs()-METER_LINK_MS});}
    catch(error){logger.warn?.("FIDUNIO relay meter link failed (booking stays full)",{error:String(error?.message||error)});return 0;}
  }
  /* A call ended: each of its passes is booked for the real time it could have been used. */
  async function callEnded({callId,endedAtMs}){
    const end=Number(endedAtMs)||nowMs();
    try{
      return await store.settleCall({callId:String(callId),endedAtMs:end,
        bytesFor:pass=>bookingFor({seconds:Math.max(0,(end-pass.issuedAtMs)/1000),memberCount:pass.memberCount})});
    }catch(error){logger.warn?.("FIDUNIO relay meter settle failed (booking stays full)",{error:String(error?.message||error)});return 0;}
  }
  return Object.freeze({book,callCreated,callEnded});
}
