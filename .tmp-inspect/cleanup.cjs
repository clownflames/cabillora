const fs = require("node:fs");
const path = require("node:path");
const dir = ".tmp-inspect";
if (fs.existsSync(dir)) {
  for (const name of fs.readdirSync(dir)) {
    if (/^(patch-upgrade|patch-copy|probe).*\.cjs$/.test(name)) fs.unlinkSync(path.join(dir, name));
  }
  console.log("remaining:", fs.readdirSync(dir).join(", "));
}
