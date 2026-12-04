type CacheConfig = { url: string; token: string };

export const cacheKeys = {
  publicInvoice(token: string) {
    return "cabillora:public-invoice:" + token;
  },
  settings(userId: string) {
    return "cabillora:settings:" + userId;
  },
};

function readConfig(): CacheConfig {
  return {
    url: (process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, ""),
    token: (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim(),
  };
}

export function isCacheConfigured(): boolean {
  const config = readConfig();
  return Boolean(config.url && config.token);
}

async function command<T>(path: string, init?: RequestInit): Promise<T | null> {
  const config = readConfig();
  if (!config.url || !config.token) return null;
  try {
    const response = await fetch(config.url + path, {
      ...init,
      cache: "no-store",
      headers: { authorization: "Bearer " + config.token, ...(init?.headers ?? {}) },
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { result?: T | null };
    return payload.result ?? null;
  } catch {
    // Caching is best-effort: the app must keep working when Redis is unreachable.
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const raw = await command<string>("/get/" + encodeURIComponent(key));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  await command("/set/" + encodeURIComponent(key) + "?EX=" + ttlSeconds, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(value),
  });
}

export async function cacheDelete(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  for (let index = 0; index < keys.length; index += 100) {
    await command("/pipeline", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(keys.slice(index, index + 100).map((key) => ["DEL", key])),
    });
  }
}
