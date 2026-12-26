/*
 * FIDUNIO call relay passes (Cloudflare Realtime TURN — free up to 1,000 GB a month).
 * The long-term relay key stays on the server (Firebase secret). Each call gets a pass that
 * expires after 2 hours. If Cloudflare cannot be reached, the call still tries a direct link
 * (free Cloudflare STUN), so a relay problem never blocks a call on an ordinary home network.
 */
export const STUN={urls:["stun:stun.cloudflare.com:3478"]};
export const RELAY_PASS_SECONDS=2*60*60;

export function cleanIceServers(list){
  const out=[];
  for(const s of Array.isArray(list)?list:[]){
    const urls=(Array.isArray(s?.urls)?s.urls:[s?.urls]).map(String)
      .filter(u=>/^(stun|turn|turns):[A-Za-z0-9.-]+(:\d+)?(\?transport=(udp|tcp))?$/.test(u))
      .filter(u=>!/:53(\?|$)/.test(u));  /* port 53 is blocked on many networks and only times out */
    if(!urls.length)continue;
    const row={urls};
    if(typeof s.username==="string"&&typeof s.credential==="string"){row.username=s.username;row.credential=s.credential;}
    out.push(row);
  }
  return out;
}

export async function relayIceServers({keyId,keyToken,fetcher=globalThis.fetch,logger=console}){
  if(!keyId||!keyToken)return{iceServers:[STUN],relay:false};
  try{
    const r=await fetcher(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,{
      method:"POST",headers:{Authorization:"Bearer "+keyToken,"Content-Type":"application/json"},
      body:JSON.stringify({ttl:RELAY_PASS_SECONDS}),signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw new Error("Cloudflare refused "+r.status);
    const j=await r.json();
    const list=cleanIceServers(j?.iceServers);
    if(!list.length)throw new Error("Cloudflare gave no relay");
    return{iceServers:list,relay:list.some(s=>s.urls.some(u=>u.startsWith("turn")))};
  }catch(error){
    logger.warn?.("FIDUNIO call relay pass failed",{error:String(error?.message||error)});
    return{iceServers:[STUN],relay:false};
  }
}
