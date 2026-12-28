import assert from "node:assert/strict";
import {encodeEditMessage,parseEditMessage,projectEditedMessages,visibleEditText,EDIT_PREFIX} from "./message-edit-policy.js";
const t=encodeEditMessage("abc_123-XYZ","see you at 6");
assert.ok(t.startsWith(EDIT_PREFIX+"see you at 6"));
assert.deepEqual(parseEditMessage(t),{targetId:"abc_123-XYZ",text:"see you at 6"});
assert.equal(visibleEditText(t),EDIT_PREFIX+"see you at 6");
assert.equal(parseEditMessage("✏️ Edited: hello"),null,"typed by hand, no marker: an ordinary message");
assert.equal(parseEditMessage("plain"),null);
assert.throws(()=>encodeEditMessage("bad id!","x"));
assert.throws(()=>encodeEditMessage("ok","  "));
const d=n=>new Date(2026,11,24,10,n);
const rows=[
 {id:"m1",mine:true,text:"see you at 5",createdAt:d(0)},
 {id:"m2",mine:false,text:"ok",createdAt:d(1)},
 {id:"e1",mine:true,text:encodeEditMessage("m1","see you at 6"),createdAt:d(2)},
 {id:"e2",mine:true,text:encodeEditMessage("m1","see you at 7"),createdAt:d(3)},
 {id:"x1",mine:false,text:encodeEditMessage("m1","hacked"),createdAt:d(4)},
 {id:"e3",mine:true,text:encodeEditMessage("missing","orphan"),createdAt:d(5)}
];
const out=projectEditedMessages(rows);
assert.deepEqual(out.map(m=>m.id),["m1","m2","x1","e3"],"edits that found their original are hidden; others stay");
assert.equal(out[0].text,"see you at 7","latest edit wins");
assert.ok(out[0].editedAtMs>0);
assert.equal(rows[0].text,"see you at 5","stored message unchanged");
// group: same uid required
const g=[{id:"g1",mine:false,senderUid:"A",text:"hi",createdAt:d(0)},{id:"g2",mine:false,senderUid:"B",text:encodeEditMessage("g1","bye"),createdAt:d(1)},{id:"g3",mine:false,senderUid:"A",text:encodeEditMessage("g1","hello"),createdAt:d(2)}];
const go=projectEditedMessages(g);
assert.deepEqual(go.map(m=>m.id),["g1","g2"]);assert.equal(go[0].text,"hello");
const plain=rows.slice(0,2);assert.equal(projectEditedMessages(plain),plain,"no edits: same list returned");
const pend=[{id:"m1",mine:true,text:"a",createdAt:d(0)},{id:"e1",mine:true,state:"failed",text:encodeEditMessage("m1","b"),createdAt:d(1)}];
assert.deepEqual(projectEditedMessages(pend).map(m=>m.id),["m1","e1"],"unsent edit stays visible");
console.log("message edit policy tests passed");
