/*
 * FIDUNIO "Edit message" (1.1.90, owner 24 Dec 2026): works on EVERY app version.
 *
 * An edit is sent as a NEW encrypted message (same path as any message — no database rule change):
 *   "✏️ Edited: <new text>" + an invisible marker naming the original message.
 * - FIDUNIO 1.1.90 and later: the original shows the new text with "Edited"; the edit message itself is hidden.
 * - Older versions: the edit shows as a normal message under the original ("✏️ Edited: <new text>"), readable,
 *   never a silently stale text.
 * Only the sender of the original can edit it: an edit from anyone else is shown as an ordinary message.
 */
export const EDIT_PREFIX="✏️ Edited: ";
const START="\u2063",END="\u2064",ZERO="\u200b",ONE="\u200c";
const ID_PATTERN=/^[A-Za-z0-9_-]{1,128}$/;

function encodeId(id){let out="";for(const ch of id){out+=ch.charCodeAt(0).toString(2).padStart(8,"0").replace(/0/g,ZERO).replace(/1/g,ONE);}return out;}
function decodeId(bits){
  if(!bits||bits.length%8)return"";
  let id="";
  for(let i=0;i<bits.length;i+=8){const chunk=bits.slice(i,i+8);if(!/^[\u200b\u200c]{8}$/.test(chunk))return"";id+=String.fromCharCode(parseInt(chunk.replace(/\u200b/g,"0").replace(/\u200c/g,"1"),2));}
  return ID_PATTERN.test(id)?id:"";
}

export function encodeEditMessage(originalId,newText){
  const id=String(originalId||"");if(!ID_PATTERN.test(id))throw new Error("This message cannot be edited.");
  const text=String(newText??"").trim();if(!text)throw new Error("The message cannot be empty.");
  return EDIT_PREFIX+text+START+encodeId(id)+END;
}

/* {targetId,text} for an edit message, otherwise null. */
export function parseEditMessage(raw){
  const s=String(raw??"");
  if(!s.startsWith(EDIT_PREFIX)||!s.endsWith(END))return null;
  const at=s.lastIndexOf(START);if(at<EDIT_PREFIX.length)return null;
  const targetId=decodeId(s.slice(at+1,-1));if(!targetId)return null;
  const text=s.slice(EDIT_PREFIX.length,at).trim();if(!text)return null;
  return{targetId,text};
}

/* Text without the invisible marker (for previews and copying). */
export function visibleEditText(raw){const e=parseEditMessage(raw);return e?EDIT_PREFIX+e.text:String(raw??"");}

function sameSender(a,b){
  if(!!a.mine!==!!b.mine)return false;
  const ua=String(a.senderUid||""),ub=String(b.senderUid||"");
  return !(ua&&ub&&ua!==ub);
}
function timeOf(m){const v=m?.createdAt;if(v instanceof Date)return v.getTime();const n=typeof v?.toMillis==="function"?v.toMillis():Date.parse(v||"");return Number.isFinite(n)?n:0;}

/* Messages as they are shown: each original carries its latest edit; edit messages that found their original
 * are left out. Pure: the stored messages are never changed. */
export function projectEditedMessages(rows){
  const list=Array.isArray(rows)?rows:[];
  const byId=new Map(list.map(m=>[String(m?.id??""),m]));
  const latest=new Map(),absorbed=new Set();
  list.forEach((m,index)=>{
    if(!m||m.system)return;
    const e=parseEditMessage(m.text);if(!e)return;
    const target=byId.get(e.targetId);
    if(!target||target===m||parseEditMessage(target.text)||!sameSender(target,m))return;
    /* An edit this phone has not yet got onto the server stays visible with its own Sending / Not sent mark. */
    if(m.mine&&["queued","sending","failed"].includes(String(m.state||"")))return;
    absorbed.add(m);
    const prior=latest.get(e.targetId);
    if(!prior||timeOf(m)>timeOf(prior.row)||(timeOf(m)===timeOf(prior.row)&&index>prior.index))latest.set(e.targetId,{row:m,text:e.text,index});
  });
  if(!absorbed.size)return list;
  const out=[];
  for(const m of list){
    if(absorbed.has(m))continue;
    const edit=latest.get(String(m?.id??""));
    out.push(edit?{...m,text:edit.text,editedAtMs:timeOf(edit.row)||1,editMessageId:edit.row.id,originalText:m.text}:m);
  }
  return out;
}
