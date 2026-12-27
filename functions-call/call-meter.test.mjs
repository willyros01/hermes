/* FIDUNIO relay meter: the 900 GB stop (logic, with an in-memory store that commits like the database). */
import assert from "node:assert/strict";
import {createRelayMeter,windowDays,bookingFor,METER_LIMIT_BYTES,METER_BYTES_PER_SECOND_PER_PEER,METER_WINDOW_DAYS} from "./call-meter.mjs";
import {RELAY_PASS_SECONDS} from "./call-ice.mjs";

function memStore(){
  const days=new Map(),passes=new Map();
  return{days,passes,
    async reserve({pass,days:ids,limit}){
      const used=ids.reduce((n,d)=>n+(days.get(d)||0),0);
      if(used+pass.bookedBytes>limit)return{ok:false,used};
      passes.set(pass.id,{...pass});days.set(pass.day,(days.get(pass.day)||0)+pass.bookedBytes);
      return{ok:true,used:used+pass.bookedBytes};
    },
    async linkUnclaimed({uid,callId,sinceMs}){let n=0;for(const p of passes.values())if(p.uid===uid&&p.callId===""&&!p.settled&&p.issuedAtMs>=sinceMs){p.callId=callId;n++;}return n;},
    async settleCall({callId,bytesFor}){let n=0;for(const p of passes.values()){if(p.callId!==callId||p.settled)continue;const real=Math.ceil(bytesFor(p));days.set(p.day,(days.get(p.day)||0)+real-p.bookedBytes);p.bookedBytes=real;p.settled=true;n++;}return n;}
  };
}
const quiet={warn(){},info(){}};
const DAY=86400000;
let now=Date.UTC(2026,11,27,16,0,0);
const clock=()=>now;

/* the window is 31 days, ending today */
{const w=windowDays(now);assert.equal(w.length,METER_WINDOW_DAYS);assert.equal(w[0],"2026-12-27");assert.equal(w[30],"2026-11-27");}

/* worst-case booking: 2 hours, one other person = 100 kbit/s x2 directions x2 (in and out) */
const PASS=bookingFor({seconds:RELAY_PASS_SECONDS,memberCount:2});
assert.equal(METER_BYTES_PER_SECOND_PER_PEER,50000);
assert.equal(PASS,360_000_000,"a 2-hour pass is booked as 0.36 GB");
assert.equal(bookingFor({seconds:3600,memberCount:6}),5*180_000_000,"a group of 6 counts 5 others");

/* a pass is booked at once, then corrected to the real call length when the call ends */
{const store=memStore();const m=createRelayMeter({store,nowMs:clock,passSeconds:RELAY_PASS_SECONDS,logger:quiet});
 assert.equal(await m.book({uid:"alice",callId:"",memberCount:2}),true);
 assert.equal(store.days.get("2026-12-27"),PASS,"full 2 hours booked first");
 assert.equal(await m.callCreated({callId:"c1",callerUid:"alice"}),1,"the caller's pass joins the call");
 assert.equal(await m.book({uid:"bob",callId:"c1",memberCount:2}),true);
 assert.equal(store.days.get("2026-12-27"),2*PASS);
 now+=10*60*1000;
 assert.equal(await m.callEnded({callId:"c1",endedAtMs:now}),2);
 assert.equal(store.days.get("2026-12-27"),2*600*50000,"a 10-minute call keeps 10 minutes each");
 assert.equal(await m.callEnded({callId:"c1",endedAtMs:now+DAY}),0,"settled once only");
 assert.equal(store.days.get("2026-12-27"),2*600*50000);}

/* a call longer than the pass is counted for its whole length */
{const store=memStore();now=Date.UTC(2026,11,27,16,0,0);const m=createRelayMeter({store,nowMs:clock,passSeconds:RELAY_PASS_SECONDS,logger:quiet});
 await m.book({uid:"bob",callId:"c2",memberCount:2});now+=5*3600*1000;await m.callEnded({callId:"c2",endedAtMs:now});
 assert.equal(store.days.get("2026-12-27"),5*3600*50000,"5 hours counted, not 2");}

/* a pass whose call never ends keeps its full booking */
{const store=memStore();now=Date.UTC(2026,11,27,16,0,0);const m=createRelayMeter({store,nowMs:clock,passSeconds:RELAY_PASS_SECONDS,logger:quiet});
 await m.book({uid:"carol",callId:"",memberCount:2});now+=METER_WINDOW_DAYS*DAY/2;
 assert.equal(await m.callCreated({callId:"late",callerUid:"carol"}),0,"an old pass is not taken by a later call");
 assert.equal(store.days.get("2026-12-27"),PASS);}

/* THE STOP: no pass once 900 GB (counted the worst way) would be passed within any 31 days */
{const store=memStore();now=Date.UTC(2026,11,27,16,0,0);
 store.days.set("2026-12-01",METER_LIMIT_BYTES-PASS);   /* 26 days ago: still inside the window */
 const m=createRelayMeter({store,nowMs:clock,passSeconds:RELAY_PASS_SECONDS,logger:quiet});
 assert.equal(await m.book({uid:"a",callId:"",memberCount:2}),true,"exactly up to 900 GB is allowed");
 assert.equal(await m.book({uid:"a",callId:"",memberCount:2}),false,"over 900 GB: no relay");
 const used=[...store.days.values()].reduce((a,b)=>a+b,0);
 assert.ok(used<=METER_LIMIT_BYTES,"never booked past 900 GB");
 /* the window moves on: 31 days later the old use no longer counts */
 now=Date.UTC(2026,11,27,16,0,0)+METER_WINDOW_DAYS*DAY;
 assert.equal(await m.book({uid:"a",callId:"",memberCount:2}),true,"relay comes back once the old use is past 31 days");}

/* any doubt = no relay */
{const m=createRelayMeter({store:{reserve:async()=>{throw new Error("database down");},linkUnclaimed:async()=>0,settleCall:async()=>0},passSeconds:RELAY_PASS_SECONDS,logger:quiet});
 assert.equal(await m.book({uid:"a",callId:"",memberCount:2}),false,"meter can't book: no relay");}

/* no billing month can pass 900 GB: fill every day to the stop, then check every 31-day stretch */
{const store=memStore();let t=Date.UTC(2026,11,27,0,30,0);
 const m=createRelayMeter({store,nowMs:()=>t,passSeconds:RELAY_PASS_SECONDS,logger:quiet});
 for(let d=0;d<120;d++){for(let i=0;i<400;i++){if(!await m.book({uid:"x",callId:"",memberCount:6}))break;}t+=DAY;}
 const start=Date.UTC(2026,11,27);let booked=0;
 for(let i=0;i<120;i++){let sum=0;for(let j=i;j<i+METER_WINDOW_DAYS;j++)sum+=store.days.get(new Date(start+j*DAY).toISOString().slice(0,10))||0;
   assert.ok(sum<=METER_LIMIT_BYTES,"31 days from day "+i+" stay at or under 900 GB");}
 for(const v of store.days.values())booked+=v;
 assert.ok(booked>3*METER_LIMIT_BYTES,"the relay kept working month after month, up to the stop each time");}

console.log("PASS: FIDUNIO relay stop — books the worst case, corrects to the real call length, stops before 900 GB in any 31 days, no relay when in doubt");
