/* HELP (owner, 2 Dec 2026): while a HELP is open, its people get ONLY the HELP notification —
 * no regular message notification for the HELP chat (tapping it opened the regular chat). */
import assert from "node:assert/strict";
import {createDirectMessageNotificationCore,helpSuppressesNotification} from "./direct-message-notification-core.mjs";
import {createGroupMessageNotificationCore} from "./group-message-notification-core.mjs";
import {createNotificationAdminRepositories} from "./direct-message-notification-firestore-admin-adapter.mjs";

const OPEN={state:"open",senderUid:"kid",helperUids:["mom","dad"]};
const device=uid=>({installationId:"i-"+uid,fcmToken:(uid+"-token-").repeat(8),enabled:true,showSenderName:false});

function direct({alerts,fail=false,withLookup=true}){
  const sent=[];
  const conversationRepo={get:async id=>({id,type:"direct",members:id.split("_")})};
  if(withLookup)conversationRepo.openHelpAlerts=async()=>{if(fail)throw new Error("database unavailable");return alerts;};
  const core=createDirectMessageNotificationCore({conversationRepo,
    profileRepo:{getDisplayName:async()=>""},blockRepo:{isBlockedEitherDirection:async()=>false},
    deviceRepo:{listActive:async uid=>[device(uid)],deleteIfTokenMatches:async()=>true},
    messaging:{sendEachForMulticast:async p=>{sent.push(p.tokens[0].split("-")[0]);return{successCount:1,failureCount:0,responses:[{success:true}]};}},
    logger:{warn(){}}});
  return{sent,send:(from,to)=>core.handleCreatedMessage({conversationId:`${from}_${to}`,messageId:"m",message:{senderUid:from}})};
}

/* Direct chat: the person who asked for HELP and a HELP contact, both directions → only HELP notification. */
{
  const t=direct({alerts:[OPEN]});
  assert.equal((await t.send("kid","mom")).status,"help-open","HELP open: no regular notification to the HELP contact");
  assert.equal((await t.send("mom","kid")).status,"help-open","HELP open: no regular notification back to the person who asked");
  assert.deepEqual(t.sent,[]);
}
/* Everything else stays exactly as today. */
{
  const t=direct({alerts:[]});
  assert.equal((await t.send("kid","mom")).status,"sent","no HELP: regular notification as today");
  const closed=direct({alerts:[{...OPEN,state:"safe"}]});
  assert.equal((await closed.send("kid","mom")).status,"sent","HELP closed: regular notification as today");
  const other=direct({alerts:[OPEN]});
  assert.equal((await other.send("kid","grandma")).status,"sent","someone not in the HELP: regular notification");
  assert.equal((await other.send("grandma","mom")).status,"sent","someone not in the HELP: regular notification");
  const failing=direct({alerts:[OPEN],fail:true});
  assert.equal((await failing.send("kid","mom")).status,"sent","HELP check fails: send normally (never lose a notification)");
  const old=direct({alerts:[OPEN],withLookup:false});
  assert.equal((await old.send("kid","mom")).status,"sent","without the HELP lookup: as today");
}

/* HELP group: only people outside the HELP still get the regular notification. */
async function group({name,ownerUid="kid",alerts,from="kid"}){
  const sent=[];
  const core=createGroupMessageNotificationCore({
    groupRepo:{get:async id=>({id,type:"group",name,ownerUid,memberUids:["kid","mom","dad","grandma"]}),openHelpAlerts:async()=>alerts},
    profileRepo:{getDisplayName:async()=>""},
    deviceRepo:{listActive:async uid=>[device(uid)],deleteIfTokenMatches:async()=>true},
    messaging:{sendEachForMulticast:async p=>{sent.push(...p.tokens.map(t=>t.split("-")[0]));return{successCount:p.tokens.length,failureCount:0,responses:p.tokens.map(()=>({success:true}))};}},
    logger:{warn(){}}});
  const r=await core.handleCreatedMessage({groupId:"g1",messageId:"m",message:{senderUid:from}});
  return{r,sent:sent.sort()};
}
{
  let g=await group({name:"HELP — Lucas",alerts:[OPEN]});
  assert.deepEqual(g.sent,["grandma"],"HELP group, HELP open: HELP contacts get no regular notification");
  g=await group({name:"HELP — Lucas",alerts:[OPEN],from:"mom"});
  assert.deepEqual(g.sent,["grandma"],"a HELP contact writes in the HELP group: same");
  g=await group({name:"HELP — Lucas",alerts:[{...OPEN,helperUids:["mom","dad","grandma"]}]});
  assert.equal(g.r.status,"help-open");assert.deepEqual(g.sent,[]);
  g=await group({name:"HELP — Lucas",alerts:[]});
  assert.deepEqual(g.sent,["dad","grandma","mom"],"HELP group, no open HELP: as today");
  g=await group({name:"Family",alerts:[OPEN]});
  assert.deepEqual(g.sent,["dad","grandma","mom"],"other groups: as today, even during a HELP");
  g=await group({name:"HELP — Lucas",ownerUid:"mom",alerts:[OPEN]});
  assert.deepEqual(g.sent,["dad","grandma","mom"],"a HELP group of someone else: as today");
}
assert.equal(helpSuppressesNotification({alerts:[OPEN],senderUid:"",recipientUid:"mom"}),false);

/* The database read: only open HELP alerts, only who is involved (no messages, no locations). */
{
  const asked=[];
  const db={doc(){},runTransaction(){},collection(name){return{where(f,op,v){asked.push([name,f,op,v]);return{limit(n){asked.push(n);return{get:async()=>({docs:[{data:()=>({state:"open",senderUid:"kid",helperUids:["mom"],createdAt:1})}]})};}};}};}};
  const {conversationRepo,groupRepo}=createNotificationAdminRepositories({db});
  assert.deepEqual(await conversationRepo.openHelpAlerts(),[{state:"open",senderUid:"kid",helperUids:["mom"]}]);
  assert.equal(typeof groupRepo.openHelpAlerts,"function");
  assert.deepEqual(asked,[["helpAlerts","state","==","open"],200]);
}
console.log("HELP: only the HELP notification while a HELP is open — passed");
