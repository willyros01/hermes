/* FIDUNIO relay stop on the real database engine (local Firestore emulator only, never the live database). */
import assert from "node:assert/strict";
import {initializeApp} from "firebase-admin/app";
import {getFirestore,FieldValue} from "firebase-admin/firestore";
import {createRelayMeter,METER_LIMIT_BYTES,bookingFor} from "./call-meter.mjs";
import {createMeterFirestoreStore} from "./call-meter-firestore.mjs";
import {RELAY_PASS_SECONDS} from "./call-ice.mjs";

if(!process.env.FIRESTORE_EMULATOR_HOST)throw new Error("Emulator only: FIRESTORE_EMULATOR_HOST is not set.");
initializeApp({projectId:process.env.GCLOUD_PROJECT||"demo-fidunio-meter"});
const db=getFirestore();
const store=createMeterFirestoreStore({db,FieldValue});
let now=Date.UTC(2026,11,27,16,0,0);
const m=createRelayMeter({store,nowMs:()=>now,passSeconds:RELAY_PASS_SECONDS,logger:{warn(){},info(){}}});
const PASS=bookingFor({seconds:RELAY_PASS_SECONDS,memberCount:2});
const day=async d=>Number((await db.doc(`relayMeterDays/${d}`).get()).data()?.bytes||0);

assert.equal(await m.book({uid:"alice",callId:"",memberCount:2}),true);
assert.equal(await day("2026-12-27"),PASS,"booked in one commit");
assert.equal(await m.callCreated({callId:"c1",callerUid:"alice"}),1);
assert.equal(await m.book({uid:"bob",callId:"c1",memberCount:2}),true);
now+=10*60*1000;
assert.equal(await m.callEnded({callId:"c1",endedAtMs:now}),2);
assert.equal(await day("2026-12-27"),2*600*50000,"corrected to 10 minutes each");
assert.equal(await m.callEnded({callId:"c1",endedAtMs:now}),0,"settled once only");

/* the stop, with 20 phones asking at the same moment: never past 900 GB */
await db.doc("relayMeterDays/2026-12-20").set({bytes:METER_LIMIT_BYTES-(await day("2026-12-27"))-5*PASS});
const results=await Promise.all(Array.from({length:20},(_,i)=>m.book({uid:"p"+i,callId:"",memberCount:2})));
assert.equal(results.filter(Boolean).length,5,"only 5 passes fit before the stop");
const snaps=await db.collection("relayMeterDays").get();
const total=snaps.docs.reduce((n,s)=>n+Number(s.data().bytes||0),0);
assert.ok(total<=METER_LIMIT_BYTES,"never booked past 900 GB, even all at once");
assert.equal(await m.book({uid:"late",callId:"",memberCount:2}),false,"stop holds");
console.log("PASS: FIDUNIO relay stop on the database engine — one-commit booking, correction, 20 phones at once never pass 900 GB");
