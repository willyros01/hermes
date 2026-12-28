/*
 * FIDUNIO "online" mark owner (owner, 23 Dec 2026).
 *
 * Resource owner: this module owns only the signed-in account's presenceState/presenceAt fields
 * on users/{uid}. One write at a time (serialized), never fire-and-forget, never two timers.
 * While FIDUNIO is on screen and unlocked it writes "online" at once and then every HEARTBEAT_MS;
 * when it leaves the screen it writes "away" once. Nothing else is written or shared.
 * Others count someone as online only while their last "online" write is younger than ONLINE_FOR_MS,
 * so a phone that is switched off or loses its connection drops off by itself.
 * The feature is switched on from the database (system/features.presence) — off until then.
 */
export const PRESENCE_HEARTBEAT_MS=60000;
export const PRESENCE_ONLINE_FOR_MS=150000;

/* Pure: is this profile online at nowMs? A clock that runs ahead on the other phone is treated as "now". */
export function presenceIsOnline(profile,nowMs=Date.now()){
  if(!profile||profile.presenceState!=="online")return false;
  const at=Number(profile.presenceAtMs)||0;if(!at)return false;
  const age=nowMs-Math.min(at,nowMs);
  return age<PRESENCE_ONLINE_FOR_MS;
}

export function createPresenceOwner({write,isActive,onDenied=()=>{},setTimer=setTimeout,clearTimer=clearTimeout,log=()=>{}}={}){
  let uid="",enabled=false,timer=null,queue=Promise.resolve(),lastState="",denied=false;
  function clear(){if(timer){clearTimer(timer);timer=null;}}
  function enqueue(state){
    queue=queue.then(async()=>{
      if(!enabled||!uid||denied)return;
      try{await write(uid,state);lastState=state;log("presence "+state);}
      catch(err){
        const code=String(err?.code||"").toLowerCase();
        /* The database rules are not switched on yet (or the account is stopped): stop quietly for this session. */
        if(code.includes("permission-denied")){denied=true;clear();onDenied(err);return;}
        log("presence write failed "+(code||err?.message||"?"));
      }
    });
    return queue;
  }
  function schedule(){clear();if(!enabled||denied)return;timer=setTimer(()=>{timer=null;void tick();},PRESENCE_HEARTBEAT_MS);}
  async function tick(){
    if(!enabled||denied)return;
    if(isActive()){await enqueue("online");schedule();}
    else if(lastState==="online"){await enqueue("away");}
  }
  /* Start for an account (feature on). Calling it again for the same account does nothing (started once). */
  async function start(nextUid){
    const id=String(nextUid||"");if(!id)return;
    if(enabled&&uid===id)return;
    clear();uid=id;enabled=true;denied=false;lastState="";
    await tick();
  }
  /* FIDUNIO came to the screen / was unlocked, or left it / was locked. */
  async function visibilityChanged(){
    if(!enabled||denied)return;
    if(isActive()){await enqueue("online");schedule();}
    else{clear();if(lastState==="online")await enqueue("away");}
  }
  /* Sign-out: say "away" (best effort, waited for) and stop. */
  async function stop(){
    const wasOn=enabled&&lastState==="online"&&!denied;
    clear();
    if(wasOn)await enqueue("away");
    enabled=false;uid="";lastState="";
    await queue;
  }
  return Object.freeze({start,stop,visibilityChanged,get enabled(){return enabled&&!denied;}});
}
