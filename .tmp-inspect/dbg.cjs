const fs = require("node:fs");
const all = fs.readFileSync("app/dashboard/dashboard-workspace.tsx","utf8").split("\n");
for (const target of ["placeholder=\"client@example.com\"", "htmlFor=\"invoice-client\"", "htmlFor=\"invoice-email\"", "<datalist id=\"client-options\">", "option value=\"18\"", "htmlFor=\"invoice-description\"", "defaultValue={activeClient?.email", "placeholder=\"hello@example.com\"", "clientEmail: String(form.get", "profile-placeholder-never"]) {
  const i = all.findIndex((l) => l.includes(target));
  console.log("---", target, "line", i + 1);
  for (let j = Math.max(0, i - 1); j <= i + 8 && j < all.length; j += 1) console.log(j + 1, "|" + all[j].replace(/ /g, "·"));
}
