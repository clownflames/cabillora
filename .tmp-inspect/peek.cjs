const fs = require("node:fs");
const s = fs.readFileSync("lib/invoice.ts", "utf8");
const line = s.split(/\r?\n/)[10];
console.log(JSON.stringify(line), line.length);
console.log(Array.from(line.slice(0, 4)).map((c) => c.codePointAt(0).toString(16)).join(","));
