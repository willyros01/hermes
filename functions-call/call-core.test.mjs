import assert from "node:assert/strict";
import crypto from "node:crypto";
import {createCallCore,validNewCall,callIsLive,CALL_STALE_MS} from "./call-core.mjs";
import {createCallPush,apnsJwt,VOIP_TOPIC} from "./call-push.mjs";
import {relayIceServers,cleanIceServers,STUN} from "./call-ice.mjs";

const NOW=1_800_000_000_000;
const good=(o={})=>({kind:"direct",state:"ringing",conversationId:"c1",callerUid:"alice",memberUids:["alice","bob"],parts:{alice:"joined",bob:"ringing"},createdAt:NOW,...o});

function fakeRepo(over={}){
  const log={ended:[],notified:[],removed:[]};
  const repo={
    getConversation:async()=>({type:"direct",members:["alice","bob"]}),
    isBlocked:async()=>false,
    getDisplayName:async uid=>uid==="alice"?"Alice":"Bob",
    listCallDevices:async()=>[{installationId:"i1",uid:"bob",platform:"ios-native",voipToken:"a".repeat(64),callVersion:1},{installationId:"i2",uid:"bob",platform:"android-native",fcmToken:"f".repeat(40),callVersion:1}],
    listOpenCallsFor:async()=>[],
    endCall:async(id,reason,o)=>{log.ended.push({id,reason,expect:o?.expect});return true;},
    markNotified:async(id,f)=>{log.notified.push({id,...f});},
    removeCallDevice:async(uid,i)=>{log.removed.push(i);},
    getCall:async()=>good(),
    isActiveUser:async uid=>uid!=="gone",
    ...over
  };
  return{repo,log};
}
function fakePush(result={sent:2,failed:0}){
  const calls=[];
  return{calls,ring:async a=>{calls.push(["ring",a]);return result;},cancel:async a=>{calls.push(["cancel",a]);return{sent:1,failed:0};}};
}

/* shape */
assert.equal(validNewCall(good()),true);
assert.equal(validNewCall(good({state:"active"})),false);
assert.equal(validNewCall(good({memberUids:["alice","bob","carol"],parts:{alice:"joined",bob:"ringing",carol:"ringing"}})),false,"Step 1: two people only");
assert.equal(validNewCall(good({parts:{alice:"ringing",bob:"ringing"}})),false);
assert.equal(validNewCall(good({memberUids:["alice","alice"]})),false);
assert.equal(callIsLive(good(),NOW+1000),true);
assert.equal(callIsLive(good(),NOW+CALL_STALE_MS+1),false,"a ringing call older than 2 minutes is dead");

/* rings the other person's phones with the caller's name */
{const {repo,log}=fakeRepo();const push=fakePush();const core=createCallCore({repo,push,nowMs:()=>NOW,logger:{}});
 const r=await core.callCreated({callId:"k1",call:good()});
 assert.equal(r.ok,true);assert.equal(push.calls[0][0],"ring");assert.equal(push.calls[0][1].uid,"bob");
 assert.deepEqual(push.calls[0][1].data,{callId:"k1",callerName:"Alice",conversationId:"c1"});
 assert.equal(log.notified.length,1);assert.equal(log.ended.length,0);}

/* the ring timer is set once the phones are rung; a timer problem never stops the call */
{const {repo}=fakeRepo();const set=[];const core=createCallCore({repo,push:fakePush(),schedule:async id=>{set.push(id);},nowMs:()=>NOW,logger:{}});
 const r=await core.callCreated({callId:"t1",call:good()});assert.equal(r.timer,true);assert.deepEqual(set,["t1"]);}
{const {repo}=fakeRepo();const core=createCallCore({repo,push:fakePush(),schedule:async()=>{throw new Error("queue down");},nowMs:()=>NOW,logger:{}});
 const r=await core.callCreated({callId:"t2",call:good()});assert.equal(r.ok,true);assert.equal(r.timer,false);}
{const {repo}=fakeRepo({listCallDevices:async()=>[]});const set=[];const core=createCallCore({repo,push:fakePush(),schedule:async id=>{set.push(id);},nowMs:()=>NOW,logger:{}});
 await core.callCreated({callId:"t3",call:good()});assert.deepEqual(set,[],"no timer for a call that never rang");}

/* ring time over: a call still ringing ends as missed; answered or ended calls are left alone */
{const {repo,log}=fakeRepo();const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 const r=await core.ringTimeout({callId:"t4"});assert.deepEqual(r,{ok:true,ended:true,reason:"missed"});
 assert.deepEqual(log.ended[0],{id:"t4",reason:"missed",expect:"ringing"});}
{const {repo,log}=fakeRepo({getCall:async()=>good({state:"active",parts:{alice:"joined",bob:"joined"}})});const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 assert.equal((await core.ringTimeout({callId:"t5"})).ended,false);assert.equal(log.ended.length,0,"an answered call is never ended by the timer");}
{const {repo,log}=fakeRepo({getCall:async()=>null});const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 assert.equal((await core.ringTimeout({callId:"t6"})).reason,"not-found");assert.equal(log.ended.length,0);}
{const {repo}=fakeRepo();const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 assert.equal((await core.ringTimeout({callId:"../x"})).reason,"bad-id");}

/* not their chat */
{const {repo,log}=fakeRepo({getConversation:async()=>({type:"direct",members:["alice","carol"]})});const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 assert.equal((await core.callCreated({callId:"k2",call:good()})).reason,"not-a-chat");assert.equal(log.ended[0].reason,"failed");}

/* blocked either way */
{const {repo,log}=fakeRepo({isBlocked:async(u,o)=>u==="bob"&&o==="alice"});const push=fakePush();const core=createCallCore({repo,push,nowMs:()=>NOW,logger:{}});
 assert.equal((await core.callCreated({callId:"k3",call:good()})).reason,"blocked");assert.equal(push.calls.length,0);assert.equal(log.ended[0].reason,"blocked");}

/* busy on a live call; a dead call is closed instead */
{const {repo,log}=fakeRepo({listOpenCallsFor:async()=>[{id:"old",call:good({state:"active",createdAt:NOW-60000})}]});const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 assert.equal((await core.callCreated({callId:"k4",call:good()})).reason,"busy");}
{const {repo,log}=fakeRepo({listOpenCallsFor:async()=>[{id:"dead",call:good({createdAt:NOW-CALL_STALE_MS-5000})}]});const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 assert.equal((await core.callCreated({callId:"k5",call:good()})).ok,true);assert.deepEqual(log.ended[0],{id:"dead",reason:"missed",expect:"ringing"});}

/* other person on an older app: "needs to update" */
{const {repo,log}=fakeRepo({listCallDevices:async()=>[]});const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 assert.equal((await core.callCreated({callId:"k6",call:good()})).reason,"old-version");assert.equal(log.ended[0].reason,"old-version");}

/* a phone Apple/Google no longer knows is removed */
{const {repo,log}=fakeRepo();const core=createCallCore({repo,push:fakePush({sent:1,failed:1,badDevices:["i1"]}),nowMs:()=>NOW,logger:{}});
 await core.callCreated({callId:"k7",call:good()});assert.deepEqual(log.removed,["i1"]);}

/* caller hangs up while it rings: the other phones are told to stop */
{const {repo}=fakeRepo();const push=fakePush();const core=createCallCore({repo,push,nowMs:()=>NOW,logger:{}});
 const r=await core.callUpdated({callId:"k8",before:good(),after:good({state:"ended",endReason:"cancelled"})});
 assert.equal(r.cancelled,1);assert.equal(push.calls[0][0],"cancel");assert.equal(push.calls[0][1].data.reason,"cancelled");
 const r2=await core.callUpdated({callId:"k8",before:good({state:"active",parts:{alice:"joined",bob:"joined"}}),after:good({state:"ended"})});
 assert.equal(r2.cancelled,0,"nothing to cancel once answered");}

/* relay pass only for someone on the live call */
{const {repo}=fakeRepo();const core=createCallCore({repo,push:fakePush(),nowMs:()=>NOW,logger:{}});
 assert.equal(await core.mayGetRelay({uid:"bob",callId:"k1"}),true);
 assert.equal(await core.mayGetRelay({uid:"eve",callId:"k1"}),false);
 assert.equal(await core.mayGetRelay({uid:"alice",callId:""}),true,"an active member starting a call");
 assert.equal(await core.mayGetRelay({uid:"gone",callId:""}),false,"a suspended member gets no pass");}

/* Apple sign-in token is a valid ES256 signature */
{const {privateKey,publicKey}=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"});
 const pem=privateKey.export({type:"pkcs8",format:"pem"});
 const jwt=apnsJwt({keyId:"UF7A77Q2QM",teamId:"VXMLKHF72B",keyPem:pem,nowSec:100});
 const [h,b,s]=jwt.split(".");
 assert.deepEqual(JSON.parse(Buffer.from(h,"base64url")),{alg:"ES256",kid:"UF7A77Q2QM"});
 assert.deepEqual(JSON.parse(Buffer.from(b,"base64url")),{iss:"VXMLKHF72B",iat:100});
 assert.equal(crypto.verify("sha256",Buffer.from(h+"."+b),{key:publicKey,dsaEncoding:"ieee-p1363"},Buffer.from(s,"base64url")),true);

 /* ring: Apple wake-up to the iPhone, Firebase data to Android; cancel never sends an Apple wake-up */
 const sentApple=[];const fcm=[];
 const push=createCallPush({messaging:{sendEachForMulticast:async m=>{fcm.push(m);return{successCount:1,failureCount:0,responses:[{}]};}},
   getApnsKey:()=>({keyId:"UF7A77Q2QM",teamId:"VXMLKHF72B",keyPem:pem}),send:async a=>{sentApple.push(a);return{status:200};},nowMs:()=>NOW,logger:{}});
 const devices=[{installationId:"i1",platform:"ios-native",voipToken:"a".repeat(64)},{installationId:"i2",platform:"android-native",fcmToken:"f".repeat(40)}];
 const r=await push.ring({uid:"bob",devices,data:{callId:"k1",callerName:"Alice",conversationId:"c1"}});
 assert.equal(r.sent,2);assert.equal(sentApple.length,1);assert.deepEqual(sentApple[0].payload,{type:"call-invite",callId:"k1",callerName:"Alice",conversationId:"c1"});
 assert.equal(sentApple[0].expirySec,Math.floor(NOW/1000)+45);
 assert.equal(fcm[0].data.type,"call-invite");assert.equal(fcm[0].android.priority,"high");assert.equal("notification" in fcm[0],false);
 await push.cancel({uid:"bob",devices,data:{callId:"k1",reason:"cancelled"}});
 assert.equal(sentApple.length,1,"no Apple wake-up for a cancel");assert.equal(fcm[1].data.type,"call-cancel");
 /* a dead Apple token is reported */
 const p2=createCallPush({messaging:{sendEachForMulticast:async()=>({successCount:0,failureCount:0,responses:[]})},getApnsKey:()=>({keyId:"K",teamId:"T",keyPem:pem}),send:async()=>({status:410,reason:"Unregistered"}),logger:{}});
 assert.deepEqual((await p2.ring({uid:"bob",devices:[devices[0]],data:{callId:"k",callerName:"A",conversationId:"c"}})).badDevices,["i1"]);
 assert.equal(VOIP_TOPIC,"io.github.willyros01.fidunio.voip");}

/* relay passes */
assert.deepEqual(cleanIceServers([{urls:["stun:stun.cloudflare.com:3478","turn:turn.cloudflare.com:53?transport=udp","turn:turn.cloudflare.com:3478?transport=udp","javascript:x"],username:"u",credential:"p"}]),
  [{urls:["stun:stun.cloudflare.com:3478","turn:turn.cloudflare.com:3478?transport=udp"],username:"u",credential:"p"}]);
{const r=await relayIceServers({keyId:"k",keyToken:"t",fetcher:async(url,o)=>{assert.match(url,/\/v1\/turn\/keys\/k\/credentials\/generate-ice-servers$/);assert.equal(o.headers.Authorization,"Bearer t");
  return{ok:true,json:async()=>({iceServers:[{urls:["turns:turn.cloudflare.com:443?transport=tcp"],username:"u",credential:"p"}]})};},logger:{}});
 assert.equal(r.relay,true);}
{const r=await relayIceServers({keyId:"k",keyToken:"t",fetcher:async()=>({ok:false,status:500}),logger:{}});
 assert.deepEqual(r,{iceServers:[STUN],relay:false},"Cloudflare down: the call still tries a direct link");}
{const r=await relayIceServers({keyId:"",keyToken:"",logger:{}});assert.equal(r.relay,false);}

console.log("PASS: FIDUNIO call server — rings, busy, blocked, old version, cancel, Apple key token, relay passes, ring timer");

/* the Apple request itself, against a local HTTP/2 stand-in for Apple */
{const http2=await import("node:http2");
 const seen=[];
 const srv=http2.createServer();srv.on("stream",(st,h)=>{let b="";st.on("data",c=>b+=c);st.on("end",()=>{seen.push({h,b});const bad=h[":path"].endsWith("dead");st.respond({":status":bad?410:200});st.end(bad?JSON.stringify({reason:"Unregistered"}):"");});});
 await new Promise(r=>srv.listen(0,r));const host="http://127.0.0.1:"+srv.address().port;
 const {apnsSend}=await import("./call-push.mjs");
 const ok=await apnsSend({token:"ab".repeat(32),jwt:"J",payload:{type:"call-invite"},expirySec:9,host});
 assert.deepEqual(ok,{status:200,reason:""});
 assert.equal(seen[0].h["apns-push-type"],"voip");assert.equal(seen[0].h["apns-topic"],"io.github.willyros01.fidunio.voip");
 assert.equal(seen[0].h.authorization,"bearer J");assert.equal(seen[0].h["apns-expiration"],"9");assert.equal(seen[0].b,'{"type":"call-invite"}');
 assert.deepEqual(await apnsSend({token:"dead",jwt:"J",payload:{},expirySec:9,host}),{status:410,reason:"Unregistered"});
 assert.equal((await apnsSend({token:"x",jwt:"J",payload:{},expirySec:9,host:"http://127.0.0.1:1"})).status,0,"no connection: reported, never thrown");
 srv.close();console.log("PASS: Apple call wake-up request format");}
