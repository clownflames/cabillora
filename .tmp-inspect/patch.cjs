const fs = require("node:fs");
const file = "lib/workspace.ts";
let all = fs.readFileSync(file, "utf8").split("\n");
const start = all.findIndex((l) => l.startsWith("async function resolveClientId("));
let end = -1;
for (let i = start + 1; i < all.length; i += 1) { if (all[i].includes("return created[0]?.id ?? id;")) { end = i; break; } }
if (start < 0 || end < 0) { console.error("resolve block not found", start, end); process.exit(1); }
all.splice(start, end - start + 1,
  "async function resolveClientId(",
  " userId: string,",
  " name: string,",
  " email: string,",
  " phone: string,",
  "): Promise<string | null> {",
  " const normalizedEmail = email.trim().toLowerCase();",
  " const normalizedPhone = phone.trim();",
  " const match = normalizedEmail",
  " ? eq(clients.email, normalizedEmail)",
  " : normalizedPhone",
  " ? eq(clients.phone, normalizedPhone)",
  " : eq(clients.name, name);",
  " const existing = await db",
  " .select()",
  " .from(clients)",
  " .where(and(eq(clients.userId, userId), match))",
  " .limit(1);",
  " if (existing[0]) {",
  " const nextName = existing[0].name === name ? existing[0].name : name;",
  " const nextPhone = existing[0].phone || normalizedPhone;",
  " if (nextName !== existing[0].name || nextPhone !== existing[0].phone) {",
  " await db",
  " .update(clients)",
  " .set({ name: nextName, phone: nextPhone })",
  " .where(eq(clients.id, existing[0].id));",
  " }",
  " return existing[0].id;",
  " }",
  " const id = crypto.randomUUID();",
  " await db",
  " .insert(clients)",
  " .values({",
  " id,",
  " userId,",
  " name,",
  " company: name,",
  " email: normalizedEmail,",
  " phone: normalizedPhone,",
  " })",
  " .onConflictDoNothing();",
  " const created = await db",
  " .select({ id: clients.id })",
  " .from(clients)",
  " .where(and(eq(clients.userId, userId), match))",
  " .limit(1);",
  " return created[0]?.id ?? id;",
  "}",
);
const out = [];
const hits = {};
function hit(k) { hits[k] = (hits[k] || 0) + 1; }
for (const line of all) {
  const indent = line.match(/^\s*/)[0];
  const t = line.trim();
  if (line.includes("resolveClientId(user.id, input.clientName, input.clientEmail)")) { hit("resolveCreate"); out.push(line.replace("input.clientEmail);", "input.clientEmail, input.clientPhone);")); continue; }
  if (t === "clientEmail: input.clientEmail,") { hit("valuesEmail"); out.push(line, indent + "clientPhone: input.clientPhone,"); continue; }
  if (t === "const clientEmail = patch.clientEmail ?? current.clientEmail;") { hit("patchEmail"); out.push(line, indent + "const clientPhone = patch.clientPhone ?? current.clientPhone;"); continue; }
  if (line.includes("resolveClientId(user.id, clientName, clientEmail)")) { hit("resolveUpdate"); out.push(line.replace("clientEmail);", "clientEmail, clientPhone);")); continue; }
  if (t === "clientEmail,") { hit("setEmail"); out.push(line, indent + "clientPhone,"); continue; }
  if (t === "const result: { name?: string; company?: string; email?: string } = {};") { hit("result"); out.push(indent + "const result: { name?: string; company?: string; email?: string; phone?: string } = {};"); continue; }
  if (t === "if (!partial || has(\"email\")) result.email = readEmail(body.email, false);") { hit("parseEmail"); out.push(indent + "if (!partial || has(\"email\")) result.email = readEmail(body.email);", indent + "if (!partial || has(\"phone\")) result.phone = readPhone(body.phone);"); continue; }
  if (t === "const input = parseClientFields(payload, false) as { name: string; company: string; email: string };") { hit("createCast"); out.push(indent + "const input = parseClientFields(payload, false) as { name: string; company: string; email: string; phone: string };"); continue; }
  if (t === "email: input.email,") { hit("inputEmail"); out.push(line, indent + "phone: input.phone,"); continue; }
  if (t === "const nextEmail = patch.email ?? existing[0].email;") { hit("nextEmail"); out.push(line, indent + "const nextPhone = patch.phone ?? existing[0].phone;"); continue; }
  if (t === "email: nextEmail,") { hit("emailNext"); out.push(line, indent + "phone: nextPhone,"); continue; }
  if (t === "email: rows[0].email,") { hit("rowsEmail"); out.push(line, indent + "phone: rows[0].phone,"); continue; }
  if (t === ".set({ clientName: nextName, clientEmail: nextEmail })") { hit("sync"); out.push(indent + ".set({ clientName: nextName, clientEmail: nextEmail, clientPhone: nextPhone })"); continue; }
  out.push(line);
}
console.log(JSON.stringify(hits));
const need = { resolveCreate: 1, valuesEmail: 1, patchEmail: 1, resolveUpdate: 1, setEmail: 1, result: 1, parseEmail: 1, createCast: 1, inputEmail: 1, nextEmail: 1, emailNext: 1, rowsEmail: 2, sync: 1 };
for (const k of Object.keys(need)) if ((hits[k] || 0) !== need[k]) { console.error("bad count", k, hits[k], need[k]); process.exit(1); }
fs.writeFileSync(file, out.join("\n"));
console.log("patched");
