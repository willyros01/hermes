/* Calls rules against the local Firestore emulator (demo project only). */
import fs from "node:fs";
import {initializeTestEnvironment} from "@firebase/rules-unit-testing";
import {doc,setDoc,updateDoc,getDoc,deleteDoc,serverTimestamp,collection,query,where,getDocs,addDoc,writeBatch} from "firebase/firestore";
const rules=fs.readFileSync("firestore.rules","utf8");
const env=await initializeTestEnvironment({projectId:"demo-fidunio-call-rules",firestore:{rules,host:"127.0.0.1",port:8080}});
await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();
  for(const [uid,name] of [["alice","Alice"],["bob","Bob"],["eve","Eve"]])
    await setDoc(doc(db,"users/"+uid),{displayName:name,email:uid+"@x.invalid",systemRole:"user",active:true,status:"active"});
  await setDoc(doc(db,"system/features"),{calls:true});
  await setDoc(doc(db,"conversations/c1"),{type:"direct",members:["alice","bob"]});
  await setDoc(doc(db,"conversations/c2"),{type:"direct",members:["alice","eve"]});
});
const as=uid=>env.authenticatedContext(uid).firestore();
const alice=as("alice"),bob=as("bob"),eve=as("eve");
let failures=0;
async function t(label,p,expectOk){try{await p;if(!expectOk){failures++;console.log("FAIL: "+label+" should have been refused");}else console.log("ok: "+label);}
  catch(e){if(expectOk){failures++;console.log("FAIL: "+label+" refused: "+e.message);}else console.log("ok (refused): "+label);}}
const call=(o={})=>({kind:"direct",conversationId:"c1",callerUid:"alice",memberUids:["alice","bob"],state:"ringing",parts:{alice:"joined",bob:"ringing"},createdAt:serverTimestamp(),...o});

await t("Alice calls Bob in their chat",setDoc(doc(alice,"calls/k1"),call()),true);
await t("call and its encrypted offers saved together",(async()=>{const b=writeBatch(alice);b.set(doc(alice,"calls/kb"),call());b.set(doc(alice,"calls/kb/sig/offer-d1"),{fromUid:"alice",toUid:"bob",kind:"offer",env:{v:1,iv:"x",ct:"y",device:"d1"},createdAt:serverTimestamp()});await b.commit();})(),true);
await t("Alice calls in someone else's name",setDoc(doc(alice,"calls/k2"),call({callerUid:"bob",parts:{alice:"ringing",bob:"joined"}})),false);
await t("Alice calls Bob through a chat he is not in",setDoc(doc(alice,"calls/k3"),call({conversationId:"c2"})),false);
await t("Eve calls into Alice and Bob's chat",setDoc(doc(eve,"calls/k4"),call({callerUid:"eve",memberUids:["eve","bob"],parts:{eve:"joined",bob:"ringing"}})),false);
await t("a call starting as already answered",setDoc(doc(alice,"calls/k5"),call({state:"active"})),false);
await t("three people (Step 1 is one-to-one)",setDoc(doc(alice,"calls/k6"),call({memberUids:["alice","bob","eve"],parts:{alice:"joined",bob:"ringing",eve:"ringing"}})),false);
await t("an extra field",setDoc(doc(alice,"calls/k7"),call({secret:"x"})),false);
await t("Bob sees the call",getDoc(doc(bob,"calls/k1")),true);
await t("Eve cannot see the call",getDoc(doc(eve,"calls/k1")),false);
await t("Bob lists his calls",getDocs(query(collection(bob,"calls"),where("memberUids","array-contains","bob"),where("state","in",["ringing","active"]))),true);
await t("Eve lists Bob's calls",getDocs(query(collection(eve,"calls"),where("memberUids","array-contains","bob"))),false);
await t("Alice answers for Bob",updateDoc(doc(alice,"calls/k1"),{state:"active","parts.bob":"joined",answeredAt:serverTimestamp()}),false);
/* encrypted setup details */
await t("Alice sends Bob the encrypted offer",setDoc(doc(alice,"calls/k1/sig/s1"),{fromUid:"alice",toUid:"bob",kind:"offer",env:{v:3,ct:"x"},createdAt:serverTimestamp()}),true);
await t("Alice writes as Bob",setDoc(doc(alice,"calls/k1/sig/s2"),{fromUid:"bob",toUid:"alice",kind:"offer",env:{},createdAt:serverTimestamp()}),false);
await t("Alice sends to Eve on her call with Bob",setDoc(doc(alice,"calls/k1/sig/s3"),{fromUid:"alice",toUid:"eve",kind:"ice",env:{},createdAt:serverTimestamp()}),false);
await t("Bob reads the offer",getDocs(query(collection(bob,"calls/k1/sig"),where("toUid","==","bob"))),true);
await t("Eve reads the offer",getDocs(query(collection(eve,"calls/k1/sig"),where("toUid","==","bob"))),false);
await t("change a setup detail",updateDoc(doc(alice,"calls/k1/sig/s1"),{kind:"answer"}),false);
await t("Bob answers",updateDoc(doc(bob,"calls/k1"),{state:"active","parts.bob":"joined",answeredAt:serverTimestamp()}),true);
await t("Bob answers twice",updateDoc(doc(bob,"calls/k1"),{state:"active","parts.bob":"joined",answeredAt:serverTimestamp()}),false);
await t("Bob hangs up",updateDoc(doc(bob,"calls/k1"),{state:"ended",endReason:"hangup",endedAt:serverTimestamp(),"parts.bob":"left","parts.alice":"left"}),true);
await t("reopen an ended call",updateDoc(doc(alice,"calls/k1"),{state:"active"}),false);
await t("setup details after the call ended",setDoc(doc(alice,"calls/k1/sig/s4"),{fromUid:"alice",toUid:"bob",kind:"ice",env:{},createdAt:serverTimestamp()}),false);
await t("delete a call",deleteDoc(doc(alice,"calls/k1")),false);
/* decline and missed */
await t("new call",setDoc(doc(alice,"calls/k8"),call()),true);
await t("Bob declines",updateDoc(doc(bob,"calls/k8"),{state:"ended",endReason:"declined",endedAt:serverTimestamp(),"parts.bob":"declined"}),true);
await t("new call",setDoc(doc(alice,"calls/k9"),call()),true);
await t("unknown end reason",updateDoc(doc(alice,"calls/k9"),{state:"ended",endReason:"busy",endedAt:serverTimestamp()}),false);
await t("Alice's phone marks it missed",updateDoc(doc(alice,"calls/k9"),{state:"ended",endReason:"missed",endedAt:serverTimestamp(),"parts.bob":"missed"}),true);
/* blocked */
await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),"users/bob/blocks/alice"),{blockedUid:"alice",createdAt:new Date()});});
await t("Bob blocked Alice: no call",setDoc(doc(alice,"calls/k10"),call()),false);
await env.withSecurityRulesDisabled(async c=>{await deleteDoc(doc(c.firestore(),"users/bob/blocks/alice"));await setDoc(doc(c.firestore(),"system/features"),{calls:false});});
await t("calls switched off: no call",setDoc(doc(alice,"calls/k11"),call()),false);
/* call devices */
const ios={uid:"bob",installationId:"d1",platform:"ios-native",voipToken:"ab".repeat(32),callVersion:1,enabled:true,updatedAt:serverTimestamp()};
await t("Bob registers his iPhone for calls",setDoc(doc(bob,"users/bob/callDevices/d1"),ios),true);
await t("Bob registers an Android phone",setDoc(doc(bob,"users/bob/callDevices/d2"),{uid:"bob",installationId:"d2",platform:"android-native",fcmToken:"f".repeat(40),callVersion:1,enabled:true,updatedAt:serverTimestamp()}),true);
await t("Eve registers a phone for Bob",setDoc(doc(eve,"users/bob/callDevices/d3"),{...ios,installationId:"d3"}),false);
await t("a bad Apple token",setDoc(doc(bob,"users/bob/callDevices/d4"),{...ios,installationId:"d4",voipToken:"not-hex"}),false);
await t("Eve reads Bob's phones",getDoc(doc(eve,"users/bob/callDevices/d1")),false);
await t("list anyone's phones",getDocs(collection(bob,"users/bob/callDevices")),false);
await t("Bob signs out: phone removed",deleteDoc(doc(bob,"users/bob/callDevices/d1")),true);
/* public call keys */
const key={uid:"bob",installationId:"d1",callPub:{kty:"EC",crv:"P-256",x:"A".repeat(43),y:"B".repeat(43)},endorse:{alice:"tag"},updatedAt:serverTimestamp()};
await t("Bob publishes his device call key",setDoc(doc(bob,"users/bob/callKeys/d1"),key),true);
await t("Eve publishes a key for Bob",setDoc(doc(eve,"users/bob/callKeys/d9"),{...key,installationId:"d9"}),false);
await t("a key with a bad shape",setDoc(doc(bob,"users/bob/callKeys/d2"),{...key,installationId:"d2",callPub:{kty:"RSA"}}),false);
await t("Alice reads Bob's call keys",getDocs(collection(alice,"users/bob/callKeys")),true);
await t("Bob removes his key at sign-out",deleteDoc(doc(bob,"users/bob/callKeys/d1")),true);
await env.cleanup();
if(failures){console.log(failures+" calls rule check(s) failed");process.exit(1);}
console.log("PASS: FIDUNIO calls rules");
