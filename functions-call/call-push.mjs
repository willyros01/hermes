/*
 * FIDUNIO call ringing.
 *  - iPhone/iPad: Apple "incoming call" wake-up (VoIP push) sent straight to Apple — Firebase cannot send it.
 *    Apple rule: the app must show its call screen for every one of these, so they are sent only to ring.
 *  - Android: high-priority Firebase data message; the app shows its full-screen call alert.
 * The push holds only the call id, the caller's display name and the chat id — never call keys.
 */
import http2 from "node:http2";
import crypto from "node:crypto";

export const APNS_HOST="https://api.push.apple.com";
export const BUNDLE_ID="io.github.willyros01.fidunio";
export const VOIP_TOPIC=BUNDLE_ID+".voip";
const TOKEN=/^[0-9a-f]{64,200}$/i;

export function apnsJwt({keyId,teamId,keyPem,nowSec=Math.floor(Date.now()/1000)}){
  const b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
  const head=b({alg:"ES256",kid:keyId}),body=b({iss:teamId,iat:nowSec});
  const sig=crypto.sign("sha256",Buffer.from(head+"."+body),{key:crypto.createPrivateKey(keyPem),dsaEncoding:"ieee-p1363"}).toString("base64url");
  return head+"."+body+"."+sig;
}

export function voipPayload(data){
  return{type:"call-invite",callId:String(data.callId),callerName:String(data.callerName),conversationId:String(data.conversationId)};
}
export function androidMessage(tokens,data,type){
  return{tokens,data:{type,callId:String(data.callId),callerName:String(data.callerName||""),conversationId:String(data.conversationId||""),reason:String(data.reason||"")},
    android:{priority:"high",ttl:45000}};
}

/* One HTTP/2 request to Apple. Returns {status, reason}. */
export function apnsSend({token,jwt,payload,expirySec,connect=http2.connect,host=APNS_HOST,timeoutMs=10000}){
  return new Promise(resolve=>{
    let done=false;const finish=v=>{if(!done){done=true;try{client.close();}catch{}resolve(v);}};
    const client=connect(host);
    client.on("error",e=>finish({status:0,reason:String(e?.code||e?.message||e)}));
    const req=client.request({":method":"POST",":path":"/3/device/"+token,authorization:"bearer "+jwt,
      "apns-topic":VOIP_TOPIC,"apns-push-type":"voip","apns-priority":"10","apns-expiration":String(expirySec)});
    let status=0,body="";
    req.on("response",h=>{status=Number(h[":status"]||0);});
    req.on("data",c=>{body+=c;});
    req.on("end",()=>{let reason="";try{reason=JSON.parse(body||"{}").reason||"";}catch{}finish({status,reason});});
    req.on("error",e=>finish({status:0,reason:String(e?.code||e?.message||e)}));
    req.setTimeout?.(timeoutMs,()=>finish({status:0,reason:"timeout"}));
    req.end(JSON.stringify(payload));
  });
}

export function createCallPush({messaging,getApnsKey,send=apnsSend,nowMs=()=>Date.now(),logger=console}={}){
  if(typeof messaging?.sendEachForMulticast!=="function")throw new Error("Firebase Messaging is required.");
  let jwt="",jwtAt=0;
  function bearer(){
    const now=nowMs();
    if(jwt&&now-jwtAt<40*60*1000)return jwt;   /* Apple: refresh between 20 and 60 minutes */
    const {keyId,teamId,keyPem}=getApnsKey?.()||{};
    if(!keyId||!teamId||!keyPem)throw new Error("Apple push key missing.");
    jwt=apnsJwt({keyId,teamId,keyPem,nowSec:Math.floor(now/1000)});jwtAt=now;return jwt;
  }
  async function deliver({uid,devices,data,type}){
    let sent=0,failed=0;const badDevices=[];
    const ios=devices.filter(d=>d.platform==="ios-native"&&TOKEN.test(String(d.voipToken||"")));
    const android=devices.filter(d=>d.platform==="android-native"&&typeof d.fcmToken==="string"&&d.fcmToken.length>=20);
    /* Apple wake-ups only to RING (Apple requires a call screen for each one). */
    if(type==="call-invite"){
      for(const d of ios){
        const r=await send({token:d.voipToken,jwt:bearer(),payload:voipPayload(data),expirySec:Math.floor(nowMs()/1000)+45});
        if(r.status===200)sent++;
        else{failed++;if(r.status===410||r.reason==="BadDeviceToken"||r.reason==="Unregistered"||r.reason==="DeviceTokenNotForTopic")badDevices.push(d.installationId);
          logger.warn?.("FIDUNIO call Apple send failed",{uid,status:r.status,reason:r.reason});}
      }
    }
    if(android.length){
      const r=await messaging.sendEachForMulticast(androidMessage(android.map(d=>d.fcmToken),data,type));
      sent+=Number(r?.successCount||0);failed+=Number(r?.failureCount||0);
      (r?.responses||[]).forEach((x,i)=>{const code=String(x?.error?.code||"");if(code.includes("registration-token-not-registered")||code.includes("invalid-registration-token"))badDevices.push(android[i].installationId);});
    }
    return{sent,failed,badDevices};
  }
  return Object.freeze({
    ring:({uid,devices,data})=>deliver({uid,devices,data,type:"call-invite"}),
    cancel:({uid,devices,data})=>deliver({uid,devices,data,type:"call-cancel"})
  });
}
