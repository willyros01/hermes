/*
 * FIDUNIO message links (2026-11-24, FID-LINKS-20261108).
 * Turns http/https web addresses in an already-decrypted message into tappable
 * links. Everything else stays escaped text. Presentation only: nothing is
 * fetched, stored or sent. Links open outside FIDUNIO (system browser).
 */
const URL_PATTERN=/\bhttps?:\/\/[^\s<>"'`]+/gi;
const TRAILING=/[.,;:!?)\]}'"»”’]+$/;
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
export function safeWebLink(candidate){
  try{const url=new URL(candidate);return (url.protocol==="https:"||url.protocol==="http:")&&url.hostname?url.href:"";}catch{return"";}
}
export function linkifyMessageText(text){
  const source=String(text??"");let html="",last=0;
  for(const match of source.matchAll(URL_PATTERN)){
    let raw=match[0];const start=match.index;
    const trail=raw.match(TRAILING)?.[0]||"";
    if(trail&&!(trail.startsWith(")")&&raw.includes("(")))raw=raw.slice(0,raw.length-trail.length);
    const href=safeWebLink(raw);
    html+=escapeHtml(source.slice(last,start));
    html+=href?`<a class="msg-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(raw)}</a>`:escapeHtml(raw);
    last=start+raw.length;
  }
  return html+escapeHtml(source.slice(last));
}

/* Link previews (FID-LINKS-20261108, owner 23 Dec). The FIDUNIO server never sees a link: the phone showing the
 * message reads the page itself (iPhone, iPad, Android apps; the web app shows the plain link). Only https pages
 * on public addresses are read; nothing is stored on the server. */
export function firstWebLink(text){
  const source=String(text??"");
  for(const match of source.matchAll(URL_PATTERN)){
    let raw=match[0];const trail=raw.match(TRAILING)?.[0]||"";
    if(trail&&!(trail.startsWith(")")&&raw.includes("(")))raw=raw.slice(0,raw.length-trail.length);
    const href=safeWebLink(raw);
    if(href&&previewableLink(href))return href;
  }
  return "";
}
export function previewableLink(href){
  try{
    const u=new URL(href);
    if(u.protocol!=="https:"||u.username||u.password)return false;
    const h=u.hostname.toLowerCase().replace(/^\[|\]$/g,"");
    if(!h.includes(".")||h==="localhost"||h.endsWith(".local")||h.endsWith(".internal")||h.endsWith(".localhost"))return false;
    if(/^\d+\.\d+\.\d+\.\d+$/.test(h)){const [a,b]=h.split(".").map(Number);if(a===10||a===127||a===0||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===100&&b>=64&&b<=127))return false;}
    if(h.includes(":"))return false;
    return true;
  }catch{return false;}
}
function decodeEntities(s){return String(s||"").replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|#39|nbsp);/gi,(m,e)=>{e=e.toLowerCase();if(e[0]==="#"){const n=e[1]==="x"?parseInt(e.slice(2),16):parseInt(e.slice(1),10);return Number.isFinite(n)&&n>0&&n<0x110000?String.fromCodePoint(n):"";}return{amp:"&",lt:"<",gt:">",quot:'"',apos:"'","#39":"'",nbsp:" "}[e]||m;});}
function metaContent(html,names){
  for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){
    const key=(tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)||[])[1];
    if(!key||!names.includes(key.toLowerCase()))continue;
    const content=(tag.match(/\bcontent\s*=\s*"([^"]*)"/i)||tag.match(/\bcontent\s*=\s*'([^']*)'/i)||[])[1];
    if(content&&content.trim())return decodeEntities(content).replace(/\s+/g," ").trim();
  }
  return "";
}
export function parseLinkPreviewHtml(html,pageUrl){
  const page=safeWebLink(pageUrl);if(!page)return null;
  const head=String(html||"").slice(0,300000);
  let title=metaContent(head,["og:title","twitter:title"]);
  if(!title){const t=head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);title=t?decodeEntities(t[1]).replace(/\s+/g," ").trim():"";}
  const site=metaContent(head,["og:site_name"])||new URL(page).hostname.replace(/^www\./,"");
  let image=metaContent(head,["og:image:secure_url","og:image","twitter:image","twitter:image:src"]);
  if(image){try{image=new URL(image,page).href;}catch{image="";}if(!/^https:\/\//i.test(image)||!previewableLink(image))image="";}
  if(!title&&!image)return null;
  return{url:page,title:title.slice(0,160),site:String(site).slice(0,80),image};
}
export function linkPreviewMarkup(preview){
  if(!preview||!safeWebLink(preview.url))return"";
  const img=preview.image?`<img src="${escapeHtml(preview.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:"";
  return `<a class="link-preview msg-link" href="${escapeHtml(preview.url)}" target="_blank" rel="noopener noreferrer nofollow">${img}<span class="lp-text">${preview.title?`<span class="lp-title">${escapeHtml(preview.title)}</span>`:""}<span class="lp-site">${escapeHtml(preview.site||"")}</span></span></a>`;
}
