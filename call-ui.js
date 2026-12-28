/*
 * FIDUNIO voice calls — the in-app call screen (iPhone/iPad) and the call button's behaviour.
 * Android shows its own native call screen (CallActivity), so this screen stays hidden there.
 * KISS (owner's design rule): only what is needed now — name, one status line, Mute, Speaker, Hang up.
 */
import {nativeCallScreen,hangUpCall,setCallMuted,setCallSpeaker,onCallEvent,callStatus} from "./call-platform-adapter.js";

const ENDED={"answered-elsewhere":"Answered on another device",declined:"Call declined",missed:"No answer",busy:"Busy",
  failed:"The call could not connect",blocked:"This call can't be made","old-version":"They need to update FIDUNIO to take calls",
  "not-signed-in":"Sign in to FIDUNIO to take calls"};

function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

export function createCallUi({onEnded=()=>{},onState=()=>{}}={}){
  let call=null;        // {callId,state,role,peerName,conversationId,startedAt}
  let muted=false,speaker=false,timer=null,endText="",endTimer=null;
  let host=null;

  function ensureHost(){
    if(host&&document.body.contains(host))return host;
    host=document.createElement("div");
    host.id="fidunioCallScreen";
    host.setAttribute("role","dialog");
    host.setAttribute("aria-label","FIDUNIO call");
    host.style.cssText="position:fixed;inset:0;z-index:2147483000;display:none;flex-direction:column;align-items:center;justify-content:space-between;background:#101828;color:#fff;padding:calc(env(safe-area-inset-top) + 72px) 24px calc(env(safe-area-inset-bottom) + 48px);font-family:inherit";
    document.body.appendChild(host);
    host.addEventListener("click",e=>{
      const b=e.target.closest?.("button[data-call]");if(!b||!call)return;
      const what=b.dataset.call;
      if(what==="hang"){b.disabled=true;void hangUpCall(call.callId).catch(()=>{});}
      else if(what==="mute"){muted=!muted;void setCallMuted(muted).catch(()=>{});draw();}
      else if(what==="speaker"){speaker=!speaker;void setCallSpeaker(speaker).catch(()=>{});draw();}
    });
    return host;
  }

  function statusText(){
    if(!call)return endText;
    if(call.state==="ringing")return call.role==="caller"?"Calling…":"FIDUNIO call";
    if(call.state==="connecting")return "Connecting…";
    if(call.state==="reconnecting")return "Reconnecting…";
    const s=Math.max(0,Math.floor((Date.now()-(call.startedAt||Date.now()))/1000));
    return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
  }

  function button(id,label,bg){
    return `<button type="button" id="fidunioCall${id[0].toUpperCase()+id.slice(1)}" data-call="${id}" style="flex:1;min-height:72px;margin:0 8px;border:0;border-radius:24px;background:${bg};color:#fff;font-size:22px;font-weight:600">${esc(label)}</button>`;
  }

  function draw(){
    if(nativeCallScreen())return;
    const h=ensureHost();
    if(!call&&!endText){h.style.display="none";h.innerHTML="";return;}
    const inCall=!!call;
    h.style.display="flex";
    h.innerHTML=`<div style="text-align:center"><div id="fidunioCallName" style="font-size:36px;font-weight:700">${esc(call?.peerName||"")}</div>
      <div id="fidunioCallStatus" style="font-size:24px;margin-top:16px;color:#c8d2e1">${esc(statusText())}</div></div>
      ${inCall?`<div style="width:100%;max-width:520px"><div style="display:flex;margin-bottom:28px">${button("mute",muted?"Unmute":"Mute","#3c465a")}${button("speaker",speaker?"Earpiece":"Speaker","#3c465a")}</div>
      <div style="display:flex">${button("hang","Hang up","#c82828")}</div></div>`:"<div></div>"}`;
  }

  /* Safety (owner: cover every eventuality): while this screen shows a call, check every 3 s that the native call part
   * still has it; if not, the screen closes. It can never stay stuck over FIDUNIO. */
  let guard=null;
  function watch(){
    clearInterval(guard);guard=null;
    if(!call)return;
    guard=setInterval(async()=>{
      if(!call){clearInterval(guard);guard=null;return;}
      let st=null;try{st=await callStatus();}catch{return;}
      const n=st?.call;
      if(!n||n.state==="idle"||n.callId!==call.callId){const id=call.callId;handle({callId:id,state:"ended",reason:"hangup"});}
    },3000);
  }
  function tick(){
    clearInterval(timer);timer=null;
    if(call?.state==="active")timer=setInterval(()=>{const el=document.getElementById("fidunioCallStatus");if(el)el.textContent=statusText();},1000);
  }

  function handle(ev){
    if(!ev?.callId)return;
    if(ev.state==="ended"){
      if(call&&call.callId!==ev.callId)return;
      call=null;muted=false;speaker=false;clearInterval(timer);timer=null;
      endText=ENDED[ev.reason]||"Call ended";
      draw();
      clearTimeout(endTimer);endTimer=setTimeout(()=>{endText="";draw();},1800);
      clearInterval(guard);guard=null;
      onEnded(ev);onState(null);
      return;
    }
    if(call&&call.callId!==ev.callId)return;
    const startedAt=ev.state==="active"?(call?.state==="active"?call.startedAt:Date.now()):0;
    call={callId:ev.callId,state:ev.state,role:ev.role,peerName:ev.peerName||call?.peerName||"",conversationId:ev.conversationId||"",startedAt};
    endText="";clearTimeout(endTimer);
    /* Incoming on iPhone/iPad: Apple's call screen does the ringing; the app screen appears once answered. */
    if(call.role==="callee"&&call.state==="ringing"){onState(call);return;}
    draw();tick();watch();onState(call);
  }

  let started=false;
  async function start(){
    if(started)return;started=true;
    await onCallEvent("callState",handle);
    await onCallEvent("muted",e=>{muted=!!e?.muted;draw();});
  }
  /* The caller's own call: show "Calling…" at once (before the native part reports). */
  function showOutgoing({callId,peerName,conversationId}){handle({callId,state:"ringing",role:"caller",peerName,conversationId});}
  function current(){return call?{...call}:null;}
  return Object.freeze({start,showOutgoing,current,handle,ENDED});
}
