const fs = require("node:fs");
for (const name of ["trigger/SelectTrigger","popup/SelectPopup","item/SelectItem","value/SelectValue","group-label/SelectGroupLabel","separator/SelectSeparator","group/SelectGroup"]) {
  const t = fs.readFileSync("node_modules/@base-ui/react/select/" + name + ".d.ts", "utf8");
  console.log("=== " + name);
  console.log(t.split("\n").filter((l) => /namespace|interface Props|export declare/.test(l)).slice(0, 8).join("\n"));
}
