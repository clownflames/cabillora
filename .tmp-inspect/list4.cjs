const fs = require("node:fs");
const files = fs.readdirSync("node_modules/@base-ui/react/docs/react/components");
console.log(files.filter((f) => /dialog|select|menu|tabs/i.test(f)).join("\n"));
