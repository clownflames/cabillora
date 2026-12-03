const fs = require("node:fs");
for (const file of ["lib/workspace.ts", "lib/invoice.ts", "db/schema.ts", "app/dashboard/dashboard-workspace.tsx", "app/invoice/[id]/invoice-paper.tsx"]) {
  const s = fs.readFileSync(file, "utf8");
  console.log(file, "CRLF", (s.match(/\r\n/g) || []).length, "LF", (s.match(/\n/g) || []).length);
}
