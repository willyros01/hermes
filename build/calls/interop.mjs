/* Shared app (call-crypto.js) vs the Android call-key code: run by the calls backend workflow. */
import fs from "node:fs";
import assert from "node:assert/strict";
import {sealOffer,openAnswer,endorse,checkEndorsement} from "../../call-crypto.js";
const [step,dir]=process.argv.slice(2);
const st=dir+"/state.json";
if(step==="offer"){
  const dev=JSON.parse(fs.readFileSync(dir+"/device.json","utf8"));
  const acc=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  const accountJwk=await crypto.subtle.exportKey("jwk",acc.publicKey);
  const expect="v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\na=candidate:1 1 udp 2122260223 192.0.2.1 54400 typ host\r\n";
  const env=await sealOffer({accountPrivateKey:acc.privateKey,deviceJwk:dev.jwk,callId:"call-1",deviceId:"inst-9",sdp:expect});
  fs.writeFileSync(dir+"/offer.json",JSON.stringify({env,accountJwk,callId:"call-1",deviceId:"inst-9",expect}));
  fs.writeFileSync(st,JSON.stringify({priv:await crypto.subtle.exportKey("jwk",acc.privateKey)}));
  console.log("PASS: shared app sealed the offer for the Android device key");
}else{
  const dev=JSON.parse(fs.readFileSync(dir+"/device.json","utf8"));
  const off=JSON.parse(fs.readFileSync(dir+"/offer.json","utf8"));
  const ans=JSON.parse(fs.readFileSync(dir+"/answer.json","utf8"));
  const priv=await crypto.subtle.importKey("jwk",JSON.parse(fs.readFileSync(st,"utf8")).priv,{name:"ECDH",namedCurve:"P-256"},false,["deriveBits"]);
  const text=await openAnswer({accountPrivateKey:priv,deviceJwk:dev.jwk,callId:"call-1",deviceId:"inst-9",env:ans.env});
  assert.equal(text,"ANSWER:"+off.expect);
  await assert.rejects(openAnswer({accountPrivateKey:priv,deviceJwk:dev.jwk,callId:"call-1",deviceId:"other-device",env:ans.env}),"an answer from another device is refused");
  /* endorsement: owner vouches for a device key for one partner; only that partner's check passes */
  const owner=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  const partner=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  const eve=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  const ownerJwk=await crypto.subtle.exportKey("jwk",owner.publicKey),partnerJwk=await crypto.subtle.exportKey("jwk",partner.publicKey);
  const tag=await endorse({accountPrivateKey:owner.privateKey,partnerAccountJwk:partnerJwk,ownerUid:"bob",partnerUid:"alice",installationId:"inst-9",deviceJwk:dev.jwk});
  assert.equal(await checkEndorsement({accountPrivateKey:partner.privateKey,ownerAccountJwk:ownerJwk,ownerUid:"bob",myUid:"alice",installationId:"inst-9",deviceJwk:dev.jwk,tag}),true);
  assert.equal(await checkEndorsement({accountPrivateKey:eve.privateKey,ownerAccountJwk:ownerJwk,ownerUid:"bob",myUid:"eve",installationId:"inst-9",deviceJwk:dev.jwk,tag}),false,"someone else cannot use it");
  const fake={...dev.jwk,x:ownerJwk.x,y:ownerJwk.y};
  assert.equal(await checkEndorsement({accountPrivateKey:partner.privateKey,ownerAccountJwk:ownerJwk,ownerUid:"bob",myUid:"alice",installationId:"inst-9",deviceJwk:fake,tag}),false,"a swapped key is refused");
  console.log("PASS: shared app opened the Android answer; endorsements check out");
}
