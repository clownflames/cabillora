const fs = require("node:fs");
const all = fs.readFileSync("lib/workspace.ts","utf8").split("\n");
const start = all.findIndex((l) => l.startsWith("export type InvoiceInput = {"));
if (start < 0) { console.error("type missing"); process.exit(1); }
let emailIdx = -1;
for (let i = start + 1; i < all.length && all[i] !== "};"; i += 1) {
  if (all[i].trim() === "clientEmail: string;") { emailIdx = i; break; }
}
if (emailIdx < 0) { console.error("field missing"); process.exit(1); }
const indent = all[emailIdx].match(/^\s*/)[0];
all.splice(emailIdx + 1, 0, indent + "clientPhone: string;");
fs.writeFileSync("lib/workspace.ts", all.join("\n"));
console.log("added clientPhone to InvoiceInput");
