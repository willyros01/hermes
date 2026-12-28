/* FIDUNIO calls — shared owner, with fakes for the native call part and the database. */
import assert from "node:assert/strict";
import {createCallOwner,callLine,CALL_TEXT} from "./call-owner.js";
import {endorse,callKey,open,info,seal} from "./call-crypto.js";

const gen=()=>crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
const jwk=k=>crypto.subtle.exportKey("jwk",k).then(j=>({kty:j.kty,crv:j.crv,x:j.x,y:j.y}));
const alice=await gen(),bob=await gen(),bobDevice=await gen(),bobTablet=await gen();
const aliceJwk=await jwk(alice.publicKey),bobJwk=await jwk(bob.publicKey),devJwk=await jwk(bobDevice.publicKey),tabJwk=await jwk(bobTablet.publicKey);
/* Bob's phone vouches for its call key for Alice; Bob's tablet has not been opened since the update (no vouch). */
const tag=await endorse({accountPrivateKey:bob.privateKey,partnerAccountJwk:aliceJwk,ownerUid:"bob",partnerUid:"alice",installationId:"bob-phone-0001",deviceJwk:devJwk});

function fakes(over={}){
  const log={created:[],hung:[],taken:[],saved:[],subs:{}};
  const adapter={callsAvailable:()=>true,callPlatform:()=>"ios",nativeCallScreen:()=>false,
    requestMicrophone:async()=>({granted:true}),
    configureCalls:async()=>({callKey:devJwk,voipToken:"ab".repeat(32)}),
    callStatus:async()=>({voipToken:"ab".repeat(32)}),
    startOutgoingCall:async a=>({sdp:"OFFER-SDP-"+a.callId}),
    takeCallAnswer:async a=>{log.taken.push(a);},
    hangUpCall:async id=>{log.hung.push(id);},...(over.adapter||{})};
  const d={getUid:()=>"alice",getAccountPrivateKey:()=>alice.privateKey,getInstallationId:()=>"alice-phone-01",
    getProject:()=>({projectId:"p",apiKey:"k"}),getRefreshToken:async()=>"r",
    getPublicKey:async uid=>({publicJwk:uid==="bob"?bobJwk:aliceJwk}),
    listCallKeys:async()=>[{id:"bob-phone-0001",installationId:"bob-phone-0001",callPub:devJwk,endorse:{alice:tag}},{id:"bob-tab-0002",installationId:"bob-tab-0002",callPub:tabJwk,endorse:{}}],
    saveCallDevice:async x=>{log.saved.push(x);},getIceServers:async()=>({iceServers:[{urls:["stun:stun.cloudflare.com:3478"]}]}),
    createCall:async x=>{log.created.push(x);},
    subscribeCall:(id,on)=>{log.subs.call=on;return()=>{};},subscribeAnswers:(id,on)=>{log.subs.answers=on;return()=>{};},
    endCall:async()=>{},getAndroidPushToken:async()=>"f".repeat(40),adapter,log:()=>{},...(over.d||{})};
  return{owner:createCallOwner(d),log};
}

/* caller: offer encrypted ONLY for the vouched device; it opens with that device's key (proves the caller too) */
{const {owner,log}=fakes();
 const r=await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"});
 assert.equal(r.ok,true);
 const made=log.created[0];
 assert.equal(made.peerUid,"bob");assert.equal(made.offers.length,1,"only the vouched device gets an offer");
 assert.equal(made.offers[0].deviceId,"bob-phone-0001");
 const k=await callKey(bobDevice.privateKey,aliceJwk,"offer",r.callId,"bob-phone-0001");
 assert.equal(await open(made.offers[0].env,k,info("offer",r.callId,"bob-phone-0001")),"OFFER-SDP-"+r.callId);
 /* the answer from that device reaches the calling engine */
 const ak=await callKey(bobDevice.privateKey,aliceJwk,"answer",r.callId,"bob-phone-0001");
 const env={...await seal("ANSWER-SDP",ak,info("answer",r.callId,"bob-phone-0001")),device:"bob-phone-0001"};
 log.subs.answers([{id:"answer-bob-phone-0001",kind:"answer",fromUid:"bob",env}]);
 await new Promise(r=>setTimeout(r,50));
 assert.deepEqual(log.taken[0],{callId:r.callId,sdp:"ANSWER-SDP"});
 /* a second call while one is on */
 assert.equal((await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"})).message,CALL_TEXT.inCall);
 /* the other side hangs up: the calling engine is told */
 log.subs.call({state:"ended",endReason:"hangup"});
 assert.equal(log.hung.at(-1),r.callId);
 assert.equal(owner.current(),null);}

/* a forged answer (wrong key) is not used; the call is hung up */
{const {owner,log}=fakes();
 const r=await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"});
 const eve=await gen();const ek=await callKey(eve.privateKey,aliceJwk,"answer",r.callId,"bob-phone-0001");
 log.subs.answers([{id:"answer-bob-phone-0001",kind:"answer",fromUid:"bob",env:{...await seal("EVIL",ek,info("answer",r.callId,"bob-phone-0001")),device:"bob-phone-0001"}}]);
 await new Promise(r=>setTimeout(r,50));
 assert.equal(log.taken.length,0);assert.equal(log.hung.at(-1),r.callId);}

/* plain-word refusals */
{const {owner}=fakes({d:{listCallKeys:async()=>[]}});
 assert.equal((await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"})).message,"Bob needs to update FIDUNIO to take calls.");}
{const {owner}=fakes({d:{listCallKeys:async()=>[{id:"x",installationId:"x",callPub:tabJwk,endorse:{}}]}});
 assert.equal((await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"})).message,"Bob needs to open FIDUNIO once to take calls.");}
{const {owner}=fakes({adapter:{requestMicrophone:async()=>({granted:false})}});
 assert.equal((await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"})).message,CALL_TEXT.noMic);}
{const {owner}=fakes({adapter:{callsAvailable:()=>false}});
 assert.equal((await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"})).message,"Calls work in the FIDUNIO app.");}
{const {owner,log}=fakes({d:{createCall:async()=>{const e=new Error("Missing or insufficient permissions.");e.code="permission-denied";throw e;}}});
 const r=await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"});
 assert.equal(r.message,CALL_TEXT.blocked);assert.equal(log.hung.length,1,"the calling engine is stopped when the call cannot be saved");}

/* device registration: vouches for every chat partner, iPhone call wake-up token, saved once */
{const {owner,log}=fakes({d:{getUid:()=>"bob",getAccountPrivateKey:()=>bob.privateKey,getInstallationId:()=>"bob-phone-0001"}});
 const r=await owner.syncDevice({peers:[{uid:"alice"},{uid:"bob"}]});
 assert.equal(r.ok,true);assert.equal(r.endorsed,1);
 assert.equal(log.saved[0].platform,"ios-native");assert.equal(log.saved[0].voipToken,"ab".repeat(32));
 assert.equal(log.saved[0].endorse.alice,tag,"the same vouch Alice's phone checks");
 assert.equal((await owner.syncDevice({peers:[{uid:"alice"}]})).unchanged,true,"nothing re-saved when nothing changed");}
{const {owner,log}=fakes({adapter:{callPlatform:()=>"android"}});
 await owner.syncDevice({peers:[{uid:"bob"}]});assert.equal(log.saved[0].platform,"android-native");assert.equal(log.saved[0].fcmToken,"f".repeat(40));}
{const {owner,log}=fakes({adapter:{configureCalls:async()=>({callKey:devJwk,voipToken:""}),callStatus:async()=>({voipToken:""})}});
 assert.equal((await owner.syncDevice({peers:[]})).reason,"no-push-token");assert.equal(log.saved.length,0);}
{const {owner}=fakes({d:{getAccountPrivateKey:()=>null}});assert.equal((await owner.syncDevice({})).reason,"locked");}

/* the native part ended the call by itself: a new call can start; a native step that never answers cannot block */
{const {owner}=fakes();
 const r=await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"});assert.equal(r.ok,true);
 owner.nativeEnded(r.callId);assert.equal(owner.current(),null);
 assert.equal((await owner.startCall({conversationId:"c1",peerUid:"bob",peerName:"Bob"})).ok,true);}

/* call lines in the chat */
assert.equal(callLine({callerUid:"bob",state:"ended",endReason:"missed"},"alice"),"Missed call");
assert.equal(callLine({callerUid:"alice",state:"ended",endReason:"declined"},"alice"),"Call declined");
assert.equal(callLine({callerUid:"alice",state:"ended",endReason:"missed"},"alice"),"No answer");
assert.equal(callLine({callerUid:"alice",state:"ended",answeredAt:1000,endedAt:1000+5*60000},"alice"),"Outgoing call, 5 min");
assert.equal(callLine({callerUid:"bob",state:"ended",answeredAt:1000,endedAt:1000+20000},"alice"),"Call, 1 min");

console.log("PASS: FIDUNIO calls shared owner — vouched devices only, encrypted offer/answer, forged answer refused, plain-word refusals, device registration, call lines");
