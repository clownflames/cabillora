const fs = require("node:fs");
const files = fs.readdirSync("node_modules/@base-ui/react/select/root");
console.log(files.join("\n"));
for (const f of files.filter((n) => n.endsWith(".js"))) {
  const t = fs.readFileSync("node_modules/@base-ui/react/select/root/" + f, "utf8");
  if (t.includes("hidden")) {
    const i = t.indexOf("hidden");
    console.log("== " + f + "\n" + t.slice(Math.max(0, i - 500), i + 700));
  }
}
