import assert from "node:assert/strict";
import {createPresenceOwner,presenceIsOnline,PRESENCE_ONLINE_FOR_MS} from "./presence-owner.js";
const now=1_000_000_000_000;
assert.equal(presenceIsOnline({presenceState:"online",presenceAtMs:now-1000},now),true);
assert.equal(presenceIsOnline({presenceState:"online",presenceAtMs:now-PRESENCE_ONLINE_FOR_MS-1},now),false);
assert.equal(presenceIsOnline({presenceState:"away",presenceAtMs:now},now),false);
assert.equal(presenceIsOnline({presenceState:"online",presenceAtMs:now+600000},now),true,"clock ahead counts as now");
assert.equal(presenceIsOnline(null,now),false);
// owner: start writes online once, visibility away writes away, stop is quiet after away
const writes=[];let active=true;const timers=[];
const o=createPresenceOwner({write:async(u,s)=>{writes.push(u+":"+s);},isActive:()=>active,setTimer:(f)=>{timers.push(f);return timers.length;},clearTimer:()=>{}});
await o.start("u1");await o.start("u1");
assert.deepEqual(writes,["u1:online"],"started once");
active=false;await o.visibilityChanged();
assert.deepEqual(writes,["u1:online","u1:away"]);
await o.stop();assert.deepEqual(writes,["u1:online","u1:away"],"no second away");
// permission denied: stops quietly, no further writes
const w2=[];let denied=0;
const o2=createPresenceOwner({write:async()=>{w2.push(1);const e=new Error("no");e.code="permission-denied";throw e;},isActive:()=>true,onDenied:()=>denied++,setTimer:()=>1,clearTimer:()=>{}});
await o2.start("u2");await o2.visibilityChanged();
assert.equal(w2.length,1);assert.equal(denied,1);assert.equal(o2.enabled,false);
console.log("presence owner tests passed");
