const fs = require("node:fs");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
console.log(Object.keys(pkg.dependencies).join("\n"));
console.log("--- ui files");
console.log(fs.readdirSync("components/ui").join("\n"));
