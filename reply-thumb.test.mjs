import assert from "node:assert/strict";
import fs from "node:fs";
/* 1.1.92 (owner 25 Dec): a reply to a photo shows that photo small in the quote; tapping it opens it large. */
const app=fs.readFileSync("app.js","utf8");
assert.match(app,/function replyQuoteThumb\(c,reply\)/);
assert.match(app,/\$\{replyQuoteThumb\(c,reply\)\}<div><strong>\$\{esc\(reply\.replyToSender\)\}/);
assert.match(app,/class="attachment-media-open reply-thumb"/,"the small photo opens the large view");
assert.match(app,/if\(!runtime\)\{queueMicrotask\(\(\)=>loadAttachment\(c\.id,orig,od\)\);return"";\}/,"the photo is loaded if not yet on screen");
console.log("PASS reply thumbnail");
