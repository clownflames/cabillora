const fs = require("node:fs");
const t = fs.readFileSync("node_modules/@base-ui/react/select/root/SelectRoot.js", "utf8");
const i = t.lastIndexOf("return /*#__PURE__*/");
console.log(i);
console.log(t.slice(i, i + 2600));
