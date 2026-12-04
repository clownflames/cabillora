const fs = require("node:fs");
const path = require("node:path");
function walk(dir, depth) {
  if (depth > 2) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.endsWith(".d.ts") && !entry.name.includes(".d.")) console.log(path.join(dir, entry.name));
  }
}
walk("node_modules/@base-ui/react/dialog", 0);
