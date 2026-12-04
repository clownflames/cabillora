import { renderToStaticMarkup } from "react-dom/server";
import { Select, SelectTrigger, SelectValue } from "../components/ui/select";

const html = renderToStaticMarkup(
  <Select name="status" defaultValue="Paid" items={[{ label: "Paid", value: "Paid" }]}>
    <SelectTrigger>
      <SelectValue />
    </SelectTrigger>
  </Select>,
);
console.log(html);
