/*
 * FIDUNIO voice calls — device module (one module, same name on every device; FIDUNIO coding rule).
 *  iPhone/iPad: native FidunioCall (Apple call screen, call wake-ups, built-in calling engine).
 *  Android:     native FidunioCall (FIDUNIO's own full-screen call screen, ringing, built-in calling engine).
 *  Web:         no calls — "Calls work in the FIDUNIO app."
 * Same answers on every device.
 */
function platform(){try{return globalThis.Capacitor?.getPlatform?.()||"web";}catch{return "web";}}
function plugin(){try{return globalThis.Capacitor?.Plugins?.FidunioCall||null;}catch{return null;}}

export const CALLS_WEB_MESSAGE="Calls work in the FIDUNIO app.";
export function callPlatform(){return platform();}
/** Calls work on this device (the iPhone/iPad or Android app with the calls part). */
export function callsAvailable(){const p=platform();return (p==="ios"||p==="android")&&!!plugin();}
/** Android shows its own native call screen; on iPhone/iPad the shared app shows the in-app call screen. */
export function nativeCallScreen(){return platform()==="android";}

async function run(name,args={}){
  const p=plugin();
  if(!p||typeof p[name]!=="function")throw new Error(CALLS_WEB_MESSAGE);
  return p[name](args);
}
export const callStatus=()=>run("getStatus");
export const configureCalls=a=>run("configure",a);
export const signOutCalls=()=>plugin()?run("signOut").catch(()=>null):Promise.resolve(null);
export const requestMicrophone=()=>run("requestMicrophone");
export const startOutgoingCall=a=>run("startOutgoing",a);
export const takeCallAnswer=a=>run("takeAnswer",a);
export const hangUpCall=callId=>run("hangUp",{callId});
export const setCallMuted=muted=>run("setMuted",{muted});
export const setCallSpeaker=on=>run("setSpeaker",{on});
export const callCounters=()=>run("counters");
export const openFullScreenCallSettings=()=>run("openFullScreenSettings");
/** Events: "callState" {callId,state,role,peerName,conversationId,reason}, "voipToken" {token}, "muted" {muted}. */
export async function onCallEvent(name,handler){
  const p=plugin();
  if(!p?.addListener)return{remove(){}};
  return p.addListener(name,handler);
}
