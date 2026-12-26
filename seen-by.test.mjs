import assert from "node:assert/strict";
import fs from "node:fs";
/* 1.1.93 (owner 26 Dec): a group message's menu says who has seen it, who has it, who not yet. */
const app=fs.readFileSync("app.js","utf8"),conv=fs.readFileSync("e2ee-account-group-conversation.js","utf8");
assert.match(conv,/receiptStates:row\.senderUid===id\.uid\?Object\.fromEntries/,"each member's receipt kept for your own messages");
assert.match(app,/<strong>Seen by:<\/strong>/);assert.match(app,/<strong>Received, not seen yet:<\/strong>/);assert.match(app,/<strong>Not received yet:<\/strong>/);
assert.match(app,/const rs=message\?\.mine&&conversation\?\.cloudGroup\?message\.receiptStates:null;/,"only your own group messages");
console.log("PASS seen by");
