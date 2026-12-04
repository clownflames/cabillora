const fs = require("node:fs");
const t = fs.readFileSync("node_modules/@base-ui/react/select/root/SelectRoot.js", "utf8");
const i = t.indexOf("hiddenInputName == null");
console.log(t.slice(i, i + 1200));
