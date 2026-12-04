const crypto = require("node:crypto");
async function webHex(secret, payload) {
  const key = await crypto.webcrypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.webcrypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const secret = "test_secret_value";
const payload = "order_test123|pay_test456";
const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
webHex(secret, payload).then((actual) => console.log(actual === expected ? "HMAC_OK" : "HMAC_MISMATCH " + actual + " " + expected));
