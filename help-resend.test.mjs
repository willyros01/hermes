import assert from "node:assert/strict";
import fs from "node:fs";
/* 1.1.91 (25 Dec): a HELP group message still "Sending" after 8 s / 20 s makes the connection re-send at once. */
const app=fs.readFileSync("app.js","utf8"),fb=fs.readFileSync("firebase.js","utf8");
assert.match(fb,/export async function nudgeCloudConnection\(\)\{const s=await ensureServices\(\);await s\.fsSdk\.disableNetwork\(s\.db\);await s\.fsSdk\.enableNetwork\(s\.db\);\}/);
assert.match(app,/for\(const after of \[8000,20000\]\)setTimeout/);
assert.match(app,/if\(row&&row\.state==="sending"\)\{[^}]*nudgeCloudConnection\(\)/);
assert.match(app,/writeMyPresence,\n\s*nudgeCloudConnection,?\n[^}]*\} from "\.\/firebase\.js";/);
console.log("PASS help re-send nudge");
