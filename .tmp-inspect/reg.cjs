const fs = require("node:fs");
const t = fs.readFileSync("node_modules/@base-ui/react/utils/useRegisterFieldControl.js", "utf8");
console.log(t.slice(0, 2600));
