const fs = require("node:fs");
const t = fs.readFileSync("node_modules/@base-ui/react/select/root/SelectRoot.js", "utf8");
const i = t.indexOf("fieldStringValue");
console.log(t.slice(Math.max(0, i - 200), i + 2400));
