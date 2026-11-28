import { redis } from "./redis";
import { NextRequest } from "next/server";

// ---------- Redis (atomic INCR + EXPIRE, TTL self-heal) ----------
const LUA = `
local current = redis.call('INCR', KEYS[1])
local ttl = redis.call('TTL', KEYS[1])
if current == 1 or ttl < 0 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return {current, ttl}
`;

// ---------- In-memory fallback (sirf jab Redis down ho) ----------
type Entry = { count: number; resetAt: number };
const memory = new Map<string, Entry>();
const MEMORY_MAX_KEYS = 10_000;

function memoryLimit(key: string, limit: number, ttl: number): RateLimitResult {
  const now = Date.now();

  if (memory.size > MEMORY_MAX_KEYS) {
    for (const [k, v] of memory) {
      if (v.resetAt <= now) memory.delete(k);
    }
    if (memory.size > MEMORY_MAX_KEYS) {
      const excess = memory.size - MEMORY_MAX_KEYS;
      let i = 0;
      for (const k of memory.keys()) {
        if (i++ >= excess) break;
        memory.delete(k);
      }
    }
  }

  let entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + ttl * 1000 };
    memory.set(key, entry);
  }
  entry.count += 1;

  return {
    allowed: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

// ---------- Public API ----------
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number; // seconds
}

export async function rateLimitCheck(
  key: string,
  limit = 60,
  ttl = 60
): Promise<RateLimitResult> {
  try {
    const res = await redis.eval(LUA, 1, `rate:${key}`, ttl);
    if (!Array.isArray(res) || res.length < 2) {
      throw new Error("rateLimit: unexpected eval result");
    }
    const [current, ttlLeft] = res as [number, number];

    return {
      allowed: current <= limit,
      remaining: Math.max(0, limit - current),
      retryAfter: ttlLeft > 0 ? ttlLeft : 1,
    };
  } catch (err) {
    console.error("rateLimit: Redis down, using memory fallback:", err);
    return memoryLimit(key, limit, ttl);
  }
}

// Purane callers ke liye (true = allowed)
export async function rateLimit(key: string, limit = 60, ttl = 60): Promise<boolean> {
  return (await rateLimitCheck(key, limit, ttl)).allowed;
}

// ---------- IP extraction (trusted order only) ----------
export function getClientIP(request: NextRequest): string | null {
  // Cloudflare ke peeche ho to sabse trusted
  const cf = request.headers.get("cf-connecting-ip");
  if (cf?.trim()) return cf.trim();

  // Nginx: proxy_set_header X-Real-IP $remote_addr
  const real = request.headers.get("x-real-ip");
  if (real?.trim()) return real.trim();

  // Last resort — spoofable, isliye last
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }

  return null;
}

// ---------- Multi-identifier rate limit ----------
export async function rateLimitMulti(
  identifiers: Array<{ name: string; value: string | null | undefined }>,
  limit: number,
  ttl: number
): Promise<RateLimitResult> {
  for (const id of identifiers) {
    if (!id.value) continue;
    const r = await rateLimitCheck(`${id.name}:${id.value}`, limit, ttl);
    if (!r.allowed) return r;
  }
  return { allowed: true, remaining: limit, retryAfter: 0 };
}