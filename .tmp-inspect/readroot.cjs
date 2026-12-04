const fs = require("node:fs");
const t = fs.readFileSync("node_modules/@base-ui/react/select/root/SelectRoot.d.ts", "utf8");
console.log(t);
