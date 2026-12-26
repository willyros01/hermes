import assert from "node:assert/strict";
import fs from "node:fs";
/* 1.1.91 (owner 25 Dec): with a picture open, the message box and quick replies still work. */
const app=fs.readFileSync("app.js","utf8");
assert.match(app,/const box=under\?\.closest\?\.\("#messageBox"\)/,"a tap on the message box under the large view is recognised");
assert.match(app,/event\.stopImmediatePropagation\(\);\n\s*close\(\);/,"the large view closes once, without a second render");
assert.match(app,/if\(again\)\{again\.focus\(\);return;\}/,"the message box gets the keyboard");
assert.match(app,/if\(target\)target\.click\(\);/,"a quick reply under the finger is sent");
assert.equal(globalThis.FIDUNIO_RELEASE?.version??(await import("./version.js"),globalThis.FIDUNIO_RELEASE.version),"1.1.93");
console.log("PASS picture reply");
