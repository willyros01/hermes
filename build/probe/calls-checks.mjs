/* FIDUNIO voice calls — simulator checks (Step 1, one-to-one). Owner-approved plan CALLS-PLAN.md, 26 Dec 2026.
 * Alice = the app under test (iPhone/iPad simulator or Android emulator). Bob = a real voice engine on this test
 * machine (call-peer.mjs) with Bob's own database rights. Each check: real taps where a person taps; plain words. */
import {createBobPhone} from './call-peer.mjs';

export async function runCallChecks(x){
  const {check,js,present,shot,sleep,until,android,adb,d,fixture,admin,fsx,bobDb,bobUid,aliceUid,openChat,tapSel,unlockIfLocked,log}=x;
  const UDID=process.env.UDID;
  const peer=fixture.peers.find(p=>p.label==='Bob');
  if(!peer?.privateJwk){log('CALLS: the test seed has no Bob account key; call checks skipped (old seed)');return;}
  const bob=await createBobPhone({fsx,bobDb,bobUid,bobPrivateJwk:peer.privateJwk,aliceUid});
  const dm='dm_'+[aliceUid,bobUid].sort().join('_');
  /* The iPhone test helper does not wait for the app's answers, so each call part answer is parked in the page and
   * read back (same on Android). */
  const plugin=async(m,a={})=>{
    const key='__pc'+Math.random().toString(36).slice(2,8);
    await js(`(()=>{window.${key}=null;Capacitor.Plugins.FidunioCall.${m}(${JSON.stringify(a)}).then(r=>{window.${key}=JSON.stringify({ok:r||{}})},e=>{window.${key}=JSON.stringify({err:String(e&&e.message||e)})});return true})()`);
    const end=Date.now()+15000;
    while(Date.now()<end){const v=await js(`window.${key}`);if(v){const r=JSON.parse(v);if(r.err)throw new Error('call part: '+r.err);return r.ok;}await sleep(300);}
    throw new Error('the call part did not answer '+m);
  };
  const status=()=>plugin('getStatus').catch(()=>({}));
  const callState=async()=>((await status())?.call?.state)||'idle';
  const waitState=async(want,ms)=>{const end=Date.now()+ms;let s='';while(Date.now()<end){s=await callState();if(want.includes(s))return s;await sleep(500);}return s;};
  const appCounts=()=>plugin('counters').catch(()=>({}));
  /* The call part's own short step log (shown when a call check differs). */
  const steps=async()=>{const t=(await status())?.trace;return Array.isArray(t)&&t.length?' | call part log: '+JSON.stringify(t.slice(-8)):'';};
  const callDoc=id=>admin(async db=>{const s=await fsx.getDoc(fsx.doc(db,'calls',id));return s.exists()?s.data():null;});
  const chatText=()=>js('document.querySelector("#chatArea")?.innerText||""');
  const popupsHook=()=>js('(()=>{window.__probePopups=[];window.alert=m=>window.__probePopups.push(String(m));return true})()');
  const popups=()=>js('JSON.stringify(window.__probePopups||[])').then(JSON.parse).catch(()=>[]);
  /* Android's own call screen: find a button by its words with the touch layer (a real finger tap). */
  const androidTapText=async label=>{for(let i=0;i<10;i++){const n=d.nodes().find(n=>(n.text||'')===label);if(n){adb('shell','input','tap',String(n.x),String(n.y));return true;}await sleep(700);}return false;};
  const androidScreenHas=label=>d.nodes().some(n=>(n.text||'')===label||(n.desc||'').includes(label));
  const bringBack=async()=>{if(android){adb('shell','am','start','-n','io.github.willyros01.fidunio/.MainActivity');}await sleep(2500);await unlockIfLocked();await openChat();};

  /* Microphone allowed for the test app (a person taps Allow once; the simulator cannot show that question here). */
  /* Then FIDUNIO is started again, as after the owner switches calls on (the switch is read at start-up; the
   * FEATURES-OFF check before this one started FIDUNIO with the switch removed). */
  try{
    if(android)adb('shell','pm','grant','io.github.willyros01.fidunio','android.permission.RECORD_AUDIO');
    else x.run('xcrun',['simctl','privacy',process.env.UDID,'grant','microphone','io.github.willyros01.fidunio']);
  }catch(e){log('mic grant: '+e.message);}
  if(android)adb('shell','am','force-stop','io.github.willyros01.fidunio');else d.terminate('io.github.willyros01.fidunio');
  await sleep(2500);d.launch('io.github.willyros01.fidunio');await sleep(6000);if(!android)d.disconnect?.();
  await until(async()=>await present('.pin-code-slot')||await present('#sessionPassword')||await present('#newBtn')||await present('#tabletNewBtn'),'unlock or Messages',90000).catch(()=>{});
  await unlockIfLocked();

  await check('CALL-READY','After unlock, FIDUNIO registers this phone for calls','the phone has a call key vouched for Bob on the server, and the call button shows in the chat with Bob',async()=>{
    await openChat();
    const ok=await until(async()=>admin(async db=>{const q=await fsx.getDocs(fsx.collection(db,'users',aliceUid,'callKeys'));return q.docs.some(k=>typeof k.data().endorse?.[bobUid]==='string');}),'call key vouched for Bob',45000).then(()=>true,()=>false);
    const button=await until(()=>present('#callBtn'),'call button',20000).then(()=>true,()=>false);
    const st=await status();const s=await shot('call-ready');
    return{ok:ok&&button&&st?.hasCallKey===true,observed:`vouched call key on the server: ${ok}; call button in the chat: ${button}; call part ready on the phone: ${!!st?.hasCallKey} (${st?.platform||'?'}${st?.keyStore?', key kept in: '+st.keyStore:''})`,shots:[s]};
  });

  await check('CALL-OUT','Alice taps the call button in the chat with Bob; Bob\'s phone answers; both talk for 3 seconds; Alice taps Hang up','"Calling…", then the call connects; sound flows both ways (encrypted end to end); Hang up ends it for both; the chat shows the call',async()=>{
    await bob.register();await openChat();await popupsHook();
    await tapSel('#callBtn');
    const calling=android?await until(()=>androidScreenHas('Calling…')||androidScreenHas('Connecting…'),'call screen',15000).then(()=>true,()=>false)
      :await until(async()=>/Calling|Connecting/.test(await js('document.querySelector("#fidunioCallStatus")?.textContent||""')),'Calling…',15000).then(()=>true,()=>false);
    const s1=await shot('call-out-calling');
    let r={connected:false,callId:''};
    try{r=await bob.answerAlice();}catch(e){log('Bob answer: '+e.message);}
    const active=await waitState(['active'],25000);
    await sleep(3000);
    const app=await appCounts(),b=bob.counts();
    const timer=android?androidScreenHas('Hang up'):/^\d+:\d\d$/.test((await js('document.querySelector("#fidunioCallStatus")?.textContent||""')).trim());
    const s2=await shot('call-out-talking');
    if(android)await androidTapText('Hang up');else await tapSel('#fidunioCallHang').catch(e=>log('  Hang up: '+e.message));
    const ended=r.callId?await until(async()=>(await callDoc(r.callId))?.state==='ended','call ended on the server',15000).then(()=>true,()=>false):false;
    const idle=await waitState(['idle'],10000);
    bob.stop();
    if(android)await bringBack();else await openChat();
    const line=await until(async()=>/Outgoing call, \d+ min/.test(await chatText()),'call line',15000).then(()=>true,()=>false);
    const pops=await popups();const s3=await shot('call-out-done');
    const ok=calling&&r.connected&&active==='active'&&Number(app.bytesReceived||0)>0&&b.received>0&&timer&&ended&&idle==='idle'&&line&&!pops.length;
    const lg1=ok?'':await steps();return{ok,observed:lg1+`"Calling…" shown: ${calling}; Bob's phone connected: ${r.connected}; Alice's phone in the call: ${active}; sound Bob→Alice: ${app.bytesReceived||0} bytes; sound Alice→Bob: ${b.received} packets; call timer shown: ${timer}; ended on the server after Hang up: ${ended}; phone back to idle: ${idle}; chat shows "Outgoing call": ${line}; pop-ups: ${pops.length?JSON.stringify(pops):'none'}`,shots:[s1,s2,s3]};
  });

  await check('CALL-NO-ANSWER','Alice calls Bob; Bob\'s phone rings but nobody answers; Alice waits (1.2.1: found on the owner\'s iPad, 27 Dec)','after the ring time (47 s) Alice\'s phone ends the call by itself; the call is "missed" on the server; the chat shows "No answer"; no pop-up',async()=>{
    /* The simulator has no calls server part, so this proves the PHONE's own ring time (the live server also has one). */
    await bob.register();await openChat();await popupsHook();
    const startedAt=Date.now();
    await tapSel('#callBtn');
    const ringing=await waitState(['ringing'],15000);
    const s1=await shot('call-no-answer-calling');
    const idle=await waitState(['idle'],75000);
    const secs=Math.round((Date.now()-startedAt)/1000);
    const id=await admin(async db=>{const q=await fsx.getDocs(fsx.collection(db,'calls'));const mine=q.docs.filter(x=>x.data().callerUid===aliceUid).map(x=>({id:x.id,...x.data()}));mine.sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));return mine[0]||null;});
    if(android)await bringBack();else await openChat();
    const line=await until(async()=>/No answer/.test(await chatText()),'No answer line',15000).then(()=>true,()=>false);
    const pops=await popups();const s2=await shot('call-no-answer-done');
    const ok=ringing==='ringing'&&idle==='idle'&&secs>=40&&secs<=80&&id?.state==='ended'&&id?.endReason==='missed'&&line&&!pops.length;
    const lg=ok?'':await steps();
    return{ok,observed:lg+`calling: ${ringing}; ended by itself: ${idle} after ${secs} s; on the server: ${id?.state||'?'} / ${id?.endReason||'?'}; "No answer" in the chat: ${line}; pop-ups: ${JSON.stringify(pops)}`,shots:[s1,s2]};
  });

  await check('CALL-IN','Bob calls Alice; her phone rings; she answers; Bob talks for 3 seconds, then hangs up','her phone rings with Bob\'s name; after Answer the call connects with sound both ways; when Bob hangs up her phone ends the call; the chat shows the call',async()=>{
    await openChat();
    const c=await bob.callAlice({conversationId:dm});
    await plugin('testIncoming',{callId:c.callId,callerName:'Simulator Bob',conversationId:dm});   /* = the Apple/Google call wake-up */
    const ringing=await waitState(['ringing'],15000);
    const s1=await shot('call-in-ringing');
    const named=android?androidScreenHas('Simulator Bob'):((await status())?.call?.peerName==='Simulator Bob');
    if(android)await androidTapText('Answer');else await plugin('testAnswer');
    const r=await bob.takeAliceAnswer(c.callId,{devices:c.devices});
    const active=await waitState(['active'],25000);
    await sleep(3000);
    const app=await appCounts(),b=bob.counts();const s2=await shot('call-in-talking');
    await bob.end(c.callId,'hangup');
    const idle=await waitState(['idle'],12000);
    if(android)await bringBack();else await openChat();
    const line=await until(async()=>/(^|\n)\s*\S*\s*Call, \d+ min/.test(await chatText())||/Call, \d+ min/.test(await chatText()),'call line',15000).then(()=>true,()=>false);
    const s3=await shot('call-in-done');
    const ok=ringing==='ringing'&&named&&r.connected&&active==='active'&&Number(app.bytesReceived||0)>0&&b.received>0&&idle==='idle'&&line;
    const lg2=ok?'':await steps();return{ok,observed:lg2+`rang: ${ringing}; Bob's name shown: ${named}; answered and connected on Bob's side: ${r.connected}; Alice's phone in the call: ${active}; sound Bob→Alice: ${app.bytesReceived||0} bytes; sound Alice→Bob: ${b.received} packets; ended when Bob hung up: ${idle}; chat shows the call: ${line}`,shots:[s1,s2,s3]};
  });

  await check('CALL-DECLINE','Bob calls; Alice taps Decline','Bob\'s phone is told "declined" (server); her phone stops ringing',async()=>{
    await openChat();
    const c=await bob.callAlice({conversationId:dm});
    await plugin('testIncoming',{callId:c.callId,callerName:'Simulator Bob',conversationId:dm});
    const ringing=await waitState(['ringing'],15000);
    if(android)await androidTapText('Decline');else await plugin('testDecline');
    const doc=await until(async()=>(await callDoc(c.callId))?.state==='ended','declined on the server',12000).then(()=>callDoc(c.callId),()=>callDoc(c.callId));
    const idle=await waitState(['idle'],10000);bob.stop();
    if(android)await bringBack();
    const s=await shot('call-declined');
    const okd=ringing==='ringing'&&doc?.endReason==='declined'&&idle==='idle';const lg3=okd?'':await steps();return{ok:okd,observed:lg3+`rang: ${ringing}; server says: ${doc?.state}/${doc?.endReason}; her phone: ${idle}`,shots:[s]};
  });

  await check('CALL-MISSED','Bob calls and gives up after 8 seconds (nobody answers)','her phone stops ringing by itself; the chat shows "Missed call"',async()=>{
    await openChat();
    const c=await bob.callAlice({conversationId:dm});
    await plugin('testIncoming',{callId:c.callId,callerName:'Simulator Bob',conversationId:dm});
    const ringing=await waitState(['ringing'],15000);
    await sleep(8000);await bob.end(c.callId,'missed');
    const idle=await waitState(['idle'],12000);
    if(android)await bringBack();else await openChat();
    const line=await until(async()=>/Missed call/.test(await chatText()),'Missed call line',15000).then(()=>true,()=>false);
    const s=await shot('call-missed');
    const okm=ringing==='ringing'&&idle==='idle'&&line;const lg4=okm?'':await steps();return{ok:okm,observed:lg4+`rang: ${ringing}; stopped by itself: ${idle}; "Missed call" in the chat: ${line}`,shots:[s]};
  });

  await check('CALL-NOT-READY','Bob\'s phone is on an older FIDUNIO (no call key), then on the new one but not opened since (no vouch); Alice taps call each time','plain words: "Simulator Bob needs to update FIDUNIO to take calls." then "… needs to open FIDUNIO once to take calls."; no call is made',async()=>{
    await openChat();
    await bob.unregister();await popupsHook();await tapSel('#callBtn');await sleep(4000);
    const p1=await popups();
    await bob.register({vouch:false});await popupsHook();await tapSel('#callBtn');await sleep(4000);
    const p2=await popups();
    const made=await admin(async db=>(await fsx.getDocs(fsx.collection(db,'calls'))).docs.filter(x=>x.data().callerUid===aliceUid&&x.data().state==='ringing').length);
    await bob.register();const s=await shot('call-not-ready');
    const ok=p1[0]==='Simulator Bob needs to update FIDUNIO to take calls.'&&p2[0]==='Simulator Bob needs to open FIDUNIO once to take calls.'&&made===0&&await callState()==='idle';
    return{ok,observed:`first: ${JSON.stringify(p1)}; second: ${JSON.stringify(p2)}; calls left ringing: ${made}`,shots:[s]};
  });
}
