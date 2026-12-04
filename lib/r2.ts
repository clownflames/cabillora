import { ApiError } from "@/lib/http";

type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicBase: string;
};

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256Hex(data: ArrayBuffer | string): Promise<string> {
  const bytes = typeof data === "string" ? encoder.encode(data) : data;
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return toHex(digest);
}

async function hmacSha256(key: BufferSource, data: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data));
}

async function signingKey(secret: string, dateStamp: string): Promise<ArrayBuffer> {
  const dateKey = await hmacSha256(encoder.encode("AWS4" + secret), dateStamp);
  const regionKey = await hmacSha256(dateKey, "auto");
  const serviceKey = await hmacSha256(regionKey, "s3");
  return hmacSha256(serviceKey, "aws4_request");
}

function readConfig(): R2Config {
  return {
    accountId: (process.env.R2_ACCOUNT_ID || "").trim(),
    accessKeyId: (process.env.R2_ACCESS_KEY_ID || "").trim(),
    secretAccessKey: (process.env.R2_SECRET_ACCESS_KEY || "").trim(),
    bucket: (process.env.R2_BUCKET_NAME || "").trim(),
    publicBase: (process.env.R2_PUBLIC_URL || "").trim(),
  };
}

export function isR2Configured(): boolean {
  const config = readConfig();
  return Boolean(
    config.accountId && config.accessKeyId && config.secretAccessKey && config.bucket && config.publicBase,
  );
}

function requireConfig(): R2Config {
  const config = readConfig();
  if (!isR2Configured()) {
    throw new ApiError(
      503,
      "Logo storage is not configured. Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME and R2_PUBLIC_URL as Worker secrets.",
      "storage_not_configured",
    );
  }
  return config;
}

export async function putR2Object(input: {
  key: string;
  contentType: string;
  body: ArrayBuffer;
}): Promise<string> {
  const config = requireConfig();
  const host = config.accountId + ".r2.cloudflarestorage.com";
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = await sha256Hex(input.body);
  const canonicalUri =
    "/" + [config.bucket, ...input.key.split("/")].map((part) => encodeURIComponent(part)).join("/");
  const canonicalHeaders =
    "host:" + host + "\nx-amz-content-sha256:" + payloadHash + "\nx-amz-date:" + amzDate + "\n";
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = ["PUT", canonicalUri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = dateStamp + "/auto/s3/aws4_request";
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    await sha256Hex(canonicalRequest),
  ].join("\n");
  const key = await signingKey(config.secretAccessKey, dateStamp);
  const signature = toHex(await hmacSha256(key, stringToSign));
  const response = await fetch("https://" + host + canonicalUri, {
    method: "PUT",
    headers: {
      authorization:
        "AWS4-HMAC-SHA256 Credential=" +
        config.accessKeyId +
        "/" +
        scope +
        ", SignedHeaders=" +
        signedHeaders +
        ", Signature=" +
        signature,
      "content-type": input.contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      "cache-control": "public, max-age=31536000, immutable",
    },
    body: input.body,
  });
  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 240);
    throw new ApiError(
      502,
      "R2 rejected the logo upload" + (detail ? ": " + detail : " (HTTP " + response.status + ")."),
      "upload_failed",
    );
  }
  return config.publicBase.replace(/\/+$/, "") + "/" + input.key;
}
