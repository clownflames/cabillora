const fs = require("node:fs");
const file = "app/dashboard/dashboard-workspace.tsx";
let text = fs.readFileSync(file, "utf8");
const anchor = '        taxRate: Number(form.get("tax")),\n      };';
if (!text.includes(anchor)) throw new Error("payload anchor missing");
const replacement = '        taxRate: Number(form.get("tax")),\n        status: String(form.get("status") || "Pending") as InvoiceStatus,\n      };';
text = text.replace(anchor, replacement);
fs.writeFileSync(file, text);
console.log("status added");
