const fs = require("node:fs");
const t = fs.readFileSync("node_modules/@base-ui/react/select/trigger/SelectTrigger.d.ts", "utf8");
const i = t.indexOf("export declare namespace SelectTrigger");
console.log(t.slice(i, i + 500));
