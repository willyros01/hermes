/*
 * FIDUNIO voice calls — end-to-end encryption of call setup details (CALLS-PLAN.md, owner decision "A").
 * Same bytes as the native parts (CallCrypto.swift on iPhone/iPad, CallCrypto.java on Android):
 *   key  = HKDF-SHA256(ECDH-P256 shared x, salt "fidunio-call-v1", info "<label>|<callId>|<deviceId>", 32 bytes)
 *   seal = AES-256-GCM, 12-byte random iv, additional data = info; envelope {v:1, iv, ct} (base64url; ct includes the tag)
 * Endorsement (so nobody, not even the server, can slip in a fake device call key):
 *   tag = HMAC-SHA256(HKDF(ECDH(ownerAccount, partnerAccount), salt, "endorse|<ownerUid>|<partnerUid>"),
 *                     "<ownerUid>|<installationId>|<x>|<y>")   — only the owner and that partner can make or check it.
 * The account private key never leaves the shared app's memory; device call keys never leave their device.
 */
const SALT=new TextEncoder().encode("fidunio-call-v1");
const enc=new TextEncoder(),dec=new TextDecoder();

function subtle(){const s=globalThis.crypto?.subtle;if(!s)throw new Error("Encryption is not available on this device.");return s;}
export function b64url(bytes){let s="";const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
export function unb64url(text){const t=String(text||"").replace(/-/g,"+").replace(/_/g,"/");const p=t+"===".slice((t.length+3)%4);const s=atob(p);const out=new Uint8Array(s.length);for(let i=0;i<s.length;i++)out[i]=s.charCodeAt(i);return out;}
export function validJwk(j){return !!j&&j.kty==="EC"&&j.crv==="P-256"&&typeof j.x==="string"&&typeof j.y==="string"&&unb64url(j.x).length===32&&unb64url(j.y).length===32;}
export function info(label,callId,deviceId){return enc.encode(`${label}|${callId}|${deviceId}`);}

async function importPub(jwk){
  if(!validJwk(jwk))throw new Error("Not a valid call key.");
  return subtle().importKey("jwk",{kty:"EC",crv:"P-256",x:jwk.x,y:jwk.y,ext:true},{name:"ECDH",namedCurve:"P-256"},false,[]);
}
async function hkdfBits(privateKey,peerJwk,infoBytes){
  const shared=await subtle().deriveBits({name:"ECDH",public:await importPub(peerJwk)},privateKey,256);
  const base=await subtle().importKey("raw",shared,"HKDF",false,["deriveBits"]);
  return new Uint8Array(await subtle().deriveBits({name:"HKDF",hash:"SHA-256",salt:SALT,info:infoBytes},base,256));
}
/** AES key for one direction of one call, for one device. */
export async function callKey(privateKey,peerJwk,label,callId,deviceId){
  const raw=await hkdfBits(privateKey,peerJwk,info(label,callId,deviceId));
  return subtle().importKey("raw",raw,{name:"AES-GCM"},false,["encrypt","decrypt"]);
}
export async function seal(text,key,infoBytes){
  const iv=globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct=await subtle().encrypt({name:"AES-GCM",iv,additionalData:infoBytes,tagLength:128},key,enc.encode(text));
  return{v:1,iv:b64url(iv),ct:b64url(new Uint8Array(ct))};
}
export async function open(env,key,infoBytes){
  if(!env||Number(env.v)!==1)throw new Error("Unknown call envelope.");
  const iv=unb64url(env.iv),ct=unb64url(env.ct);
  if(iv.length!==12||ct.length<=16)throw new Error("Damaged call envelope.");
  return dec.decode(await subtle().decrypt({name:"AES-GCM",iv,additionalData:infoBytes,tagLength:128},key,ct));
}
/** Caller: encrypt the complete offer for one device of the other person. */
export async function sealOffer({accountPrivateKey,deviceJwk,callId,deviceId,sdp}){
  const i=info("offer",callId,deviceId);
  return seal(sdp,await callKey(accountPrivateKey,deviceJwk,"offer",callId,deviceId),i);
}
/** Caller: open the answer that device sent back. */
export async function openAnswer({accountPrivateKey,deviceJwk,callId,deviceId,env}){
  const i=info("answer",callId,deviceId);
  return open(env,await callKey(accountPrivateKey,deviceJwk,"answer",callId,deviceId),i);
}
function endorseText(ownerUid,installationId,jwk){return enc.encode(`${ownerUid}|${installationId}|${jwk.x}|${jwk.y}`);}
/** Owner (unlocked): vouch for one of my device call keys, for one chat partner. */
export async function endorse({accountPrivateKey,partnerAccountJwk,ownerUid,partnerUid,installationId,deviceJwk}){
  const raw=await hkdfBits(accountPrivateKey,partnerAccountJwk,enc.encode(`endorse|${ownerUid}|${partnerUid}`));
  const k=await subtle().importKey("raw",raw,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return b64url(new Uint8Array(await subtle().sign("HMAC",k,endorseText(ownerUid,installationId,deviceJwk))));
}
/** Caller (unlocked): is this device key really vouched for by its owner, for me? */
export async function checkEndorsement({accountPrivateKey,ownerAccountJwk,ownerUid,myUid,installationId,deviceJwk,tag}){
  if(typeof tag!=="string"||!tag||!validJwk(deviceJwk))return false;
  const raw=await hkdfBits(accountPrivateKey,ownerAccountJwk,enc.encode(`endorse|${ownerUid}|${myUid}`));
  const k=await subtle().importKey("raw",raw,{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  try{return await subtle().verify("HMAC",k,unb64url(tag),endorseText(ownerUid,installationId,deviceJwk));}catch{return false;}
}
