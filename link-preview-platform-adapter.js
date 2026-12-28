/*
 * FIDUNIO link preview platform adapter (one module, same name on every device).
 * readLinkPage(url): the app reads the web page itself, from this phone (never through the FIDUNIO server).
 *   iPhone, iPad, Android: the app's own web reader (no browser limits). Web app: not possible (browsers block
 *   reading other sites), so the answer is null and the plain tappable link is shown.
 *   Answer: {html,url} or null. Waits at most 8 s; reads at most ~600 kB of text.
 */
function nativeHttp(){try{const C=globalThis.Capacitor;if(!C?.isNativePlatform?.())return null;return C.Plugins?.CapacitorHttp||null;}catch{return null;}}
export function linkPagesReadable(){return !!nativeHttp();}
/* Diagnostic record (host and result only, never page content), so tests can see why a preview is missing. */
function note(url,result){try{const t=globalThis.FIDUNIO_LINK_TRACE||(globalThis.FIDUNIO_LINK_TRACE=[]);t.push(new Date().toISOString().slice(11,19)+" "+(new URL(url).hostname)+" "+result);if(t.length>20)t.shift();}catch{}}
export async function readLinkPage(url){
  const http=nativeHttp();if(!http){note(url,"no app reader (web)");return null;}
  let timer=null;
  try{
    const res=await Promise.race([
      http.request({url,method:"GET",headers:{"Accept":"text/html,application/xhtml+xml","Accept-Language":"en"},responseType:"text",connectTimeout:6000,readTimeout:6000}),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("timeout")),8000);})
    ]);
    const type=String(res?.headers?.["Content-Type"]||res?.headers?.["content-type"]||"");
    if(!res||res.status<200||res.status>=300){note(url,"status "+(res?.status??"none"));return null;}
    if(type&&!/html/i.test(type)){note(url,"not a web page ("+type.slice(0,40)+")");return null;}
    const html=typeof res.data==="string"?res.data.slice(0,600000):"";
    note(url,html?"read "+html.length+" characters":"empty (data type "+typeof res.data+")");
    return html?{html,url:String(res.url||url)}:null;
  }catch(err){note(url,"failed: "+String(err?.message||err).slice(0,120));return null;}
  finally{clearTimeout(timer);}
}
