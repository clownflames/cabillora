const fs = require("node:fs");
const t = fs.readFileSync("node_modules/@base-ui/react/select/root/SelectRoot.d.ts", "utf8");
const i = t.indexOf("defaultValue");
console.log(t.slice(i-200, i+400));
console.log("has value prop:", /\bvalue\?/.test(t));
const popup = fs.readFileSync("node_modules/@base-ui/react/select/popup/SelectPopup.d.ts", "utf8");
console.log(popup.slice(0, 600));
