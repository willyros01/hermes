import assert from "node:assert/strict";
import fs from "node:fs";
/* 1.1.92 (25 Dec): a passing connection problem while opening FIDUNIO is retried by itself; plain words only. */
const ui=fs.readFileSync("auth-ui-clean.js","utf8");
const src=ui.slice(ui.indexOf("function isPassingConnectionProblem(error)"));const fn=new Function(src.slice(0,src.indexOf("\n}\n")+3)+";return isPassingConnectionProblem;")();
assert.equal(fn(new Error("Failed to get document because the client is offline.")),true);
assert.equal(fn({code:"unavailable",message:"x"}),true);
assert.equal(fn(new Error("Durable E2EE identity already exists; replacement is forbidden.")),false);
assert.match(ui,/if\(isPassingConnectionProblem\(error\)&&attempt<4\)/,"up to 4 automatic tries");
assert.match(ui,/Connecting to FIDUNIO… \(try \$\{attempt\+1\} of 4\)/);
assert.match(ui,/FIDUNIO's server can't be reached right now\. Check the connection, then tap Retry\./);
console.log("PASS startup retry");
