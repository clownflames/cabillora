import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

const store = new Map<string, string>();
const seen: string[] = [];
const auth: string[] = [];

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  let raw = "";
  for await (const chunk of request) raw += chunk;
  seen.push(request.method + " " + url.pathname + url.search + " " + raw);
  auth.push(String(request.headers.authorization ?? ""));
  response.setHeader("content-type", "application/json");
  if (request.method === "GET" && url.pathname.startsWith("/get/")) {
    const key = decodeURIComponent(url.pathname.slice("/get/".length));
    response.end(JSON.stringify({ result: store.get(key) ?? null }));
    return;
  }
  if (request.method === "POST" && url.pathname.startsWith("/set/")) {
    const key = decodeURIComponent(url.pathname.slice("/set/".length));
    store.set(key, raw);
    response.end(JSON.stringify({ result: "OK" }));
    return;
  }
  if (request.method === "POST" && url.pathname === "/pipeline") {
    const commands = JSON.parse(raw) as string[][];
    for (const [command, key] of commands) if (command === "DEL") store.delete(key);
    response.end(JSON.stringify(commands.map(() => ({ result: 1 }))));
    return;
  }
  response.statusCode = 404;
  response.end("{}");
});

await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address() as AddressInfo;
process.env.UPSTASH_REDIS_REST_URL = "http://127.0.0.1:" + port + "/";
process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";

const { cacheDelete, cacheGet, cacheSet, cacheKeys, isCacheConfigured } = await import("../lib/cache.ts");

const key = cacheKeys.publicInvoice("abc123");
console.log("configured:", isCacheConfigured());
console.log("miss:", await cacheGet(key));
await cacheSet(key, { invoice: { number: "INV-1" } }, 180);
console.log("hit:", JSON.stringify(await cacheGet(key)));
await cacheDelete([key]);
console.log("after delete:", await cacheGet(key));
console.log("auth ok:", auth.every((value) => value === "Bearer test-token"));
console.log("ttl ok:", seen.some((value) => value.includes("/set/") && value.includes("?EX=180")));
console.log("pipeline ok:", seen.some((value) => value.startsWith("POST /pipeline") && value.includes("DEL")));

process.env.UPSTASH_REDIS_REST_URL = "";
console.log("fail open:", await cacheGet(key), isCacheConfigured());

server.close();
