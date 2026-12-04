const fs = require("node:fs");
const dir = ".tmp-inspect";
const part1 = fs.readFileSync(dir + "/part1.txt", "utf8");
const marker = "type Props = {";
const index = part1.indexOf(marker);
if (index < 0) throw new Error("Props marker missing");
const merged1 = part1.slice(0, index) + fs.readFileSync(dir + "/part1b.txt", "utf8") + part1.slice(index);
const part2 = fs.readFileSync(dir + "/part2.txt", "utf8");
const anchor = '  const activeInvoice = invoices.find((invoice) => invoice.id === editingInvoice) ?? null;';
if (!part2.includes(anchor)) throw new Error("activeInvoice anchor missing");
const dueLines = [
  '  const today = new Date().toISOString().slice(0, 10);',
  '  const defaultDueDate = new Date();',
  '  defaultDueDate.setDate(defaultDueDate.getDate() + settings.dueDays);',
  '  const defaultDue = defaultDueDate.toISOString().slice(0, 10);',
  '',
].join("\n");
const part2fixed = part2.replace(anchor, dueLines + "\n" + anchor);
const parts = [merged1, part2fixed, "part3.txt", "part4.txt", "part5.txt", "part6.txt"].map((name, i) =>
  i === 0 || i === 1 ? name : fs.readFileSync(dir + "/" + name, "utf8"),
);
const output = parts.join("\n");
fs.writeFileSync("app/dashboard/dashboard-workspace.tsx", output);
console.log("dashboard written " + output.split("\n").length + " lines");
