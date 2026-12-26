/* TEST ONLY (local demo emulator): "Bob's phone" for the FIDUNIO call checks.
 * A real voice connection made with werift (a WebRTC engine written for Node), the SAME call encryption file as the
 * app under test (call-crypto.js from the source being tested), and Bob's own database rights (rules apply).
 * Bob's account key comes from the disposable seed. Nothing here touches a live project. */
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {RTCPeerConnection,MediaStreamTrack,RTCRtpCodecParameters,RtpPacket,RtpHeader} from 'werift';

const cryptoFile=['ios-src','app-src'].map(d=>path.resolve(d,'call-crypto.js')).find(f=>fs.existsSync(f));
if(!cryptoFile)throw new Error('call-crypto.js of the source under test was not found');
const cc=await import(pathToFileURL(cryptoFile).href);
const codecs={audio:[new RTCRtpCodecParameters({mimeType:'audio/opus',clockRate:48000,channels:2})]};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function complete(pc){
  if(pc.iceGatheringState==='complete')return;
  await new Promise(r=>{const s=pc.iceGatheringStateChange.subscribe(v=>{if(v==='complete'){try{s.unSubscribe();}catch{}r();}});setTimeout(r,6000);});
}

export async function createBobPhone({fsx,bobDb,bobUid,bobPrivateJwk,aliceUid,installationId='bob-sim-phone-01'}){
  const accountPriv=await crypto.subtle.importKey('jwk',bobPrivateJwk,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
  const device=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const dj=await crypto.subtle.exportKey('jwk',device.publicKey);
  const deviceJwk={kty:'EC',crv:'P-256',x:dj.x,y:dj.y};
  let pc=null,track=null,pump=null,received=0,sent=0;

  async function alicePublicJwk(){const s=await fsx.getDoc(fsx.doc(bobDb,'e2eePublicKeys',aliceUid));const j=s.data()?.publicJwk;if(!cc.validJwk(j))throw new Error('Alice has no published account key');return j;}

  /* Bob's phone registers for calls and vouches for its call key for Alice (what Bob's app does at unlock). */
  async function register({vouch=true}={}){
    const endorse=vouch?{[aliceUid]:await cc.endorse({accountPrivateKey:accountPriv,partnerAccountJwk:await alicePublicJwk(),ownerUid:bobUid,partnerUid:aliceUid,installationId,deviceJwk})}:{};
    const b=fsx.writeBatch(bobDb);
    b.set(fsx.doc(bobDb,'users',bobUid,'callDevices',installationId),{uid:bobUid,installationId,platform:'android-native',fcmToken:'sim-test-token-'.padEnd(40,'x'),callVersion:1,enabled:true,updatedAt:fsx.serverTimestamp()});
    b.set(fsx.doc(bobDb,'users',bobUid,'callKeys',installationId),{uid:bobUid,installationId,callPub:deviceJwk,endorse,updatedAt:fsx.serverTimestamp()});
    await b.commit();
  }
  async function unregister(){const b=fsx.writeBatch(bobDb);b.delete(fsx.doc(bobDb,'users',bobUid,'callDevices',installationId));b.delete(fsx.doc(bobDb,'users',bobUid,'callKeys',installationId));await b.commit();}

  function engine(){
    pc=new RTCPeerConnection({iceServers:[],codecs});
    track=new MediaStreamTrack({kind:'audio'});
    pc.addTransceiver(track,{direction:'sendrecv'});
    received=0;sent=0;
    pc.onTrack.subscribe(t=>t.onReceiveRtp.subscribe(()=>{received++;}));
  }
  function startSound(){
    let seq=1,ts=0;const ssrc=Math.floor(Math.random()*2**31);
    pump=setInterval(()=>{try{const pt=pc.getTransceivers()[0].sender.codec?.payloadType??111;
      track.writeRtp(new RtpPacket(new RtpHeader({payloadType:pt,sequenceNumber:seq++&0xffff,timestamp:(ts+=960)>>>0,ssrc,marker:false}),Buffer.from([0xf8,0xff,0xfe])));sent++;}catch{}},20);
  }
  async function connected(ms=25000){const end=Date.now()+ms;while(Date.now()<end){if(pc?.connectionState==='connected')return true;await sleep(250);}return false;}

  /* Alice's app calls Bob: find the ringing call, open the encrypted offer for this device, answer (one commit). */
  async function answerAlice({timeoutMs=40000}={}){
    const end=Date.now()+timeoutMs;let call=null,offer=null;
    while(Date.now()<end&&!offer){
      const q=await fsx.getDocs(fsx.query(fsx.collection(bobDb,'calls'),fsx.where('memberUids','array-contains',bobUid),fsx.where('state','==','ringing')));
      call=q.docs.map(x=>({id:x.id,...x.data()})).find(c=>c.callerUid===aliceUid);
      if(call){const o=await fsx.getDoc(fsx.doc(bobDb,'calls',call.id,'sig','offer-'+installationId)).catch(()=>null);if(o?.exists())offer=o.data();}
      if(!offer)await sleep(700);
    }
    if(!offer)throw new Error('no call from Alice with an offer for Bob\'s phone');
    const aj=await alicePublicJwk();
    const k=await cc.callKey(device.privateKey,aj,'offer',call.id,installationId);
    const sdp=await cc.open(offer.env,k,cc.info('offer',call.id,installationId));
    engine();
    await pc.setRemoteDescription({type:'offer',sdp});
    await pc.setLocalDescription(await pc.createAnswer());await complete(pc);
    const ak=await cc.callKey(device.privateKey,aj,'answer',call.id,installationId);
    const env={...await cc.seal(pc.localDescription.sdp,ak,cc.info('answer',call.id,installationId)),device:installationId};
    const b=fsx.writeBatch(bobDb);
    b.set(fsx.doc(bobDb,'calls',call.id,'sig','answer-'+installationId),{fromUid:bobUid,toUid:aliceUid,kind:'answer',env,createdAt:fsx.serverTimestamp()});
    b.update(fsx.doc(bobDb,'calls',call.id),{state:'active',['parts.'+bobUid]:'joined',answeredAt:fsx.serverTimestamp()});
    await b.commit();
    startSound();
    return{callId:call.id,connected:await connected()};
  }

  /* Bob calls Alice: Alice's vouched devices only, offer encrypted with Bob's account key, call + offers in one commit. */
  async function callAlice({conversationId}){
    const aj=await alicePublicJwk();
    const keys=(await fsx.getDocs(fsx.collection(bobDb,'users',aliceUid,'callKeys'))).docs.map(x=>({id:x.id,...x.data()}));
    const devices=[];
    for(const k of keys){if(await cc.checkEndorsement({accountPrivateKey:accountPriv,ownerAccountJwk:aj,ownerUid:aliceUid,myUid:bobUid,installationId:k.installationId||k.id,deviceJwk:k.callPub,tag:k.endorse?.[bobUid]}))devices.push({id:k.installationId||k.id,jwk:k.callPub});}
    if(!devices.length)throw new Error(`Alice's phone has no call key vouched for Bob (${keys.length} key(s) found)`);
    engine();
    await pc.setLocalDescription(await pc.createOffer());await complete(pc);
    const callId='sim'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    const b=fsx.writeBatch(bobDb);
    b.set(fsx.doc(bobDb,'calls',callId),{kind:'direct',conversationId,callerUid:bobUid,memberUids:[bobUid,aliceUid],state:'ringing',parts:{[bobUid]:'joined',[aliceUid]:'ringing'},createdAt:fsx.serverTimestamp()});
    for(const dv of devices){
      const env={...await cc.sealOffer({accountPrivateKey:accountPriv,deviceJwk:dv.jwk,callId,deviceId:dv.id,sdp:pc.localDescription.sdp}),device:dv.id};
      b.set(fsx.doc(bobDb,'calls',callId,'sig','offer-'+dv.id),{fromUid:bobUid,toUid:aliceUid,kind:'offer',env,createdAt:fsx.serverTimestamp()});
    }
    await b.commit();
    return{callId,devices:devices.map(x=>x.id)};
  }
  /* Bob's phone gets Alice's encrypted answer and connects. */
  async function takeAliceAnswer(callId,{timeoutMs=40000,devices=[]}={}){
    const end=Date.now()+timeoutMs;let row=null;
    while(Date.now()<end&&!row){
      const q=await fsx.getDocs(fsx.query(fsx.collection(bobDb,'calls',callId,'sig'),fsx.where('toUid','==',bobUid)));
      row=q.docs.map(x=>({id:x.id,...x.data()})).find(r=>r.kind==='answer');
      if(!row)await sleep(700);
    }
    if(!row)return{answered:false,connected:false};
    const dev=String(row.env.device||row.id.replace(/^answer-/,''));
    const keys=(await fsx.getDocs(fsx.collection(bobDb,'users',aliceUid,'callKeys'))).docs.map(x=>({id:x.id,...x.data()}));
    const k=keys.find(x=>(x.installationId||x.id)===dev);
    if(!k)throw new Error('answer from an unknown device '+dev);
    const sdp=await cc.openAnswer({accountPrivateKey:accountPriv,deviceJwk:k.callPub,callId,deviceId:dev,env:row.env});
    await pc.setRemoteDescription({type:'answer',sdp});
    startSound();
    return{answered:true,connected:await connected()};
  }
  async function end(callId,reason='hangup'){
    try{await fsx.updateDoc(fsx.doc(bobDb,'calls',callId),{state:'ended',endReason:reason,endedAt:fsx.serverTimestamp(),['parts.'+bobUid]:'left'});}catch{}
    stop();
  }
  function stop(){clearInterval(pump);pump=null;try{pc?.close();}catch{}pc=null;}
  function counts(){return{received,sent,state:pc?.connectionState||'closed'};}
  return{register,unregister,answerAlice,callAlice,takeAliceAnswer,end,stop,counts,installationId};
}
