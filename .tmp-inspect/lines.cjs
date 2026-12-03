const fs = require("node:fs");
const all = fs.readFileSync("lib/workspace.ts","utf8").split("\n");
for (let i = 246; i < 282; i += 1) if (/created|resolveClientId/.test(all[i])) console.log(i, JSON.stringify(all[i]));
