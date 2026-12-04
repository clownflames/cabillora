const fs = require("node:fs");
const base = "node_modules/@base-ui/react";
console.log(fs.readdirSync(base).slice(0, 40).join("\n"));
console.log("--- ui dir");
console.log(fs.readdirSync("components/ui").join("\n"));
console.log("--- cn dist");
console.log(fs.readdirSync("node_modules/cn/dist").join("\n"));
