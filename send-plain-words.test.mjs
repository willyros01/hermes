import assert from "node:assert/strict";
import fs from "node:fs";
/* 24 Dec (owner): fix A - a message that never left the phone is never Failed and is retried; no database wording.
 * Fix B - the phone keeps the message box above the keyboard. */
const app=fs.readFileSync("app.js","utf8");
const i=app.indexOf("const peerUid=await awaitBoundedOutboxReconciliation(resolvePeerUidForConversation");
const mark=app.indexOf("await markOutboxSendAttempted(payload.messageId);",i);
const send=app.indexOf("await awaitBoundedOutboxReconciliation(sendCloudMessage(payload.conversationId",i);
const prep=app.indexOf("prepareAccountDirectMessage(",i);
assert.ok(i>0&&prep>i&&mark>prep&&send>mark,"the send-attempted mark comes after the reads and just before the one write");
assert.match(app,/if\(m\.state==="queued"\)scheduleReconnectRecovery\(\);/,"a message that never left the phone is retried by itself");
assert.match(app,/requeueUnattemptedSendingOutboxMessages\(\);\n\s*scheduleReconnectRecovery\(\);/,"a slow database before sending: queued and retried, no pop-up");
assert.ok(!/firebaseError=err\?\.message/.test(app),"no raw database text is kept for display");
assert.match(app,/function plainSendProblem\(err\)/);
const src=app.slice(app.indexOf("function plainSendProblem(err)"));const fnText=src.slice(0,src.indexOf("\n}\n")+3);
const plain=new Function(fnText+";return plainSendProblem;")();
assert.equal(plain({code:"OUTBOX_RECONCILIATION_TIMEOUT",stage:"envelope-preparation",message:"The Firebase encryption-key lookup did not respond in time. The message remains safely queued."}),"Not sent yet. FIDUNIO keeps trying.");
assert.equal(plain({code:"permission-denied",message:"Missing or insufficient permissions."}),"Not sent yet. FIDUNIO keeps trying.");
assert.equal(plain(new Error("Enter a group name.")),"Enter a group name.","ordinary app messages are unchanged");
assert.match(app,/function liftPhoneComposerAboveKeyboard\(\)/,"fix B present");
assert.match(app,/if\(!vv\|\|isWideLayout\(\)\)\{composer\.style\.bottom="";return;\}/,"fix B never moves the tablet layout");
console.log("PASS send plain words and keyboard lift");
