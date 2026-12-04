const fs = require("node:fs");
function walk(dir, depth) {
  if (depth > 1) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = dir + "/" + e.name;
    if (e.isDirectory()) { if (!e.name.startsWith("node_modules")) { console.log("DIR", p); walk(p, depth + 1); } }
    else if (e.name.endsWith(".md")) console.log(p);
  }
}
walk("node_modules/@base-ui/react/docs", 0);
