// FIDUNIO 1.1.89 rules gate (owner 23 Dec 2026): edit own message, online mark, features switch.
// Emulator-only. Never point this suite at the live Firebase project.
// Rules file: NEXT_RULES env (the candidate the Cloud Shell script deploys) or ./firestore.next.rules.
import {readFileSync} from "node:fs";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {doc,getDoc,setDoc,updateDoc,serverTimestamp} from "firebase/firestore";
const rules=readFileSync(process.env.NEXT_RULES||new URL("./firestore.next.rules",import.meta.url),"utf8");
const env=await initializeTestEnvironment({projectId:"demo-fidunio-next-rules",firestore:{rules}});
const A="ownerA",B="ownerB",C="ownerC",keyA="test-key-ownerA-0001",keyB="test-key-ownerB-0001";
const dbA=env.authenticatedContext(A).firestore(),dbB=env.authenticatedContext(B).firestore(),dbC=env.authenticatedContext(C).firestore();
const results=[];
async function test(name,fn){try{await fn();results.push([name,true]);console.log("PASS",name);}catch(e){results.push([name,false]);console.error("FAIL",name,e?.message||e);}}
const pub=(uid,keyId)=>({uid,schemaVersion:1,identityVersion:1,keyId,keyAlgorithm:"ECDH-P256",publicJwk:{kty:"EC",crv:"P-256",x:"x",y:"y"},state:"ACTIVE",createdAt:new Date(),updatedAt:new Date()});
const CT="A".repeat(40),CT2="B".repeat(40),IV="C".repeat(16),IV2="D".repeat(16);
const dm=(sender,extra={})=>({senderUid:sender,senderName:"N",timeLabel:"12:00",state:"sent",createdAt:new Date(),text:"",e2ee:3,kdfVersion:1,senderKeyId:sender===A?keyA:keyB,recipientKeyId:sender===A?keyB:keyA,ciphertext:CT,iv:IV,...extra});
const gm=(sender,extra={})=>({e2ee:4,groupFormat:"fidunio-group-message-v1",keyEpoch:2,senderUid:sender,senderKeyId:sender===A?keyA:keyB,ciphertext:CT,iv:IV,state:"sent",createdAt:new Date(),receiptRevision:0,...extra});
async function seed(features){await env.clearFirestore();await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();
  for(const [u,n] of [[A,"A"],[B,"B"],[C,"C"]])await setDoc(doc(db,"users",u),{displayName:n,active:true,status:"active",systemRole:"user"});
  await setDoc(doc(db,"e2eePublicKeys",A),pub(A,keyA));await setDoc(doc(db,"e2eePublicKeys",B),pub(B,keyB));
  await setDoc(doc(db,"conversations","dm1"),{type:"direct",members:[A,B],memberNames:{},createdAt:new Date(),updatedAt:new Date()});
  await setDoc(doc(db,"conversations","dm1","messages","m1"),dm(A));
  await setDoc(doc(db,"conversations","dm1","messages","m2"),dm(B));
  await setDoc(doc(db,"conversations","dm1","messages","m3"),dm(A,{disappearAfterSeconds:300}));
  await setDoc(doc(db,"groups","g1"),{ownerUid:A,memberUids:[A,B],adminUids:[A],keyEpoch:3,name:"G"});
  await setDoc(doc(db,"groups","g1","members",A),{uid:A,role:"owner",active:true,joinedAt:new Date(0),addedByUid:A});
  await setDoc(doc(db,"groups","g1","members",B),{uid:B,role:"member",active:true,joinedAt:new Date(0),addedByUid:A,historyFrom:new Date(0)});
  await setDoc(doc(db,"groups","g1","messages","g1m1"),gm(A,{createdAt:new Date()}));
  await setDoc(doc(db,"groups","g1","messages","g1m2"),gm(B,{createdAt:new Date()}));
  if(features)await setDoc(doc(db,"system","features"),features);
});}
const directEdit=(db,id,extra={})=>updateDoc(doc(db,"conversations","dm1","messages",id),{ciphertext:CT2,iv:IV2,senderKeyId:keyA,recipientKeyId:keyB,editedAt:serverTimestamp(),...extra});
const groupEdit=(db,id,extra={})=>updateDoc(doc(db,"groups","g1","messages",id),{ciphertext:CT2,iv:IV2,keyEpoch:3,senderKeyId:keyA,editedAt:serverTimestamp(),...extra});
const presence=(db,uid,state="online")=>updateDoc(doc(db,"users",uid),{presenceState:state,presenceAt:serverTimestamp()});

// Features OFF (no system/features document): nothing new is allowed — today's behaviour.
await seed(null);
await test("01 features off: sender edit of own direct message refused",()=>assertFails(directEdit(dbA,"m1")));
await test("02 features off: own group message edit refused",()=>assertFails(groupEdit(dbA,"g1m1")));
await test("03 features off: online mark refused",()=>assertFails(presence(dbA,A)));
await test("04 features document readable by a registered user (absent = off)",()=>assertSucceeds(getDoc(doc(dbA,"system","features"))));
await test("05 profile save still works (name + picture)",()=>assertSucceeds(updateDoc(doc(dbA,"users",A),{displayName:"A2",photoURL:"data:image/jpeg;base64,AAAA",profileUpdatedAt:serverTimestamp()})));
await test("06 existing reaction still works",()=>assertSucceeds(updateDoc(doc(dbB,"conversations","dm1","messages","m1"),{reactions:{[B]:"👍"}})));

// Features ON.
await seed({messageEdit:true,presence:true,editWindowMinutes:0});
await test("10 sender edits own direct message",()=>assertSucceeds(directEdit(dbA,"m1")));
await test("11 recipient cannot edit someone else's message",()=>assertFails(updateDoc(doc(dbB,"conversations","dm1","messages","m1"),{ciphertext:CT2,iv:IV2,senderKeyId:keyB,recipientKeyId:keyA,editedAt:serverTimestamp()})));
await test("12 edit with wrong key id refused",()=>assertFails(directEdit(dbA,"m1",{senderKeyId:"wrong-key-000001"})));
await test("13 edit that also changes state refused",()=>assertFails(directEdit(dbA,"m1",{state:"read"})));
await test("14 edit with client time refused",()=>assertFails(directEdit(dbA,"m1",{editedAt:new Date()})));
await test("15 edit of a disappearing message refused",()=>assertFails(directEdit(dbA,"m3")));
await test("16 plaintext smuggled into edit refused",()=>assertFails(directEdit(dbA,"m1",{text:"plain"})));
await test("17 outsider cannot edit",()=>assertFails(updateDoc(doc(dbC,"conversations","dm1","messages","m1"),{ciphertext:CT2,iv:IV2,editedAt:serverTimestamp()})));
await test("18 bad ciphertext alphabet refused",()=>assertFails(directEdit(dbA,"m1",{ciphertext:"+".repeat(30)})));
await test("19 receipt still works after edit",()=>assertSucceeds(updateDoc(doc(dbB,"conversations","dm1","messages","m1"),{state:"delivered"})));
await test("20 sender edits own group message (current key epoch)",()=>assertSucceeds(groupEdit(dbA,"g1m1")));
await test("21 group edit with old key epoch refused",()=>assertFails(groupEdit(dbA,"g1m1",{keyEpoch:2})));
await test("22 member cannot edit another member's group message",()=>assertFails(groupEdit(dbB,"g1m1",{senderKeyId:keyB})));
await test("23 own online mark allowed",()=>assertSucceeds(presence(dbA,A)));
await test("24 away mark allowed",()=>assertSucceeds(presence(dbA,A,"away")));
await test("25 marking someone else online refused",()=>assertFails(presence(dbA,B)));
await test("26 unknown presence state refused",()=>assertFails(presence(dbA,A,"busy")));
await test("27 presence with client time refused",()=>assertFails(updateDoc(doc(dbA,"users",A),{presenceState:"online",presenceAt:new Date()})));
await test("28 presence cannot carry other profile fields",()=>assertFails(updateDoc(doc(dbA,"users",A),{presenceState:"online",presenceAt:serverTimestamp(),systemRole:"owner"})));
await test("29 nobody can write the features switch from the app",()=>assertFails(setDoc(doc(dbA,"system","features"),{messageEdit:false})));
await test("30 others can read the online mark (profile read)",()=>assertSucceeds(getDoc(doc(dbB,"users",A))));

await env.cleanup();
const failed=results.filter(r=>!r[1]);
console.log(`${results.length-failed.length}/${results.length} rules checks passed`);
if(failed.length){console.error("FAILED:",failed.map(f=>f[0]).join("; "));process.exit(1);}
