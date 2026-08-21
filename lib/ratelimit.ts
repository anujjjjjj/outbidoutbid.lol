import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

let redis: Redis | null = null;

function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  if (!redis) redis = new Redis({ url, token });
  return redis;
}

const limiters: Record<string, Ratelimit> = {};

function getLimiter(name: string, limit: number, windowSeconds: number): Ratelimit | null {
  const r = getRedis();
  if (!r) return null;
  if (!limiters[name]) {
    limiters[name] = new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
      prefix: `oob:${name}`,
      analytics: false,
    });
  }
  return limiters[name];
}

/**
 * Returns { success } — if Redis isn't configured (e.g. local dev), rate limiting
 * is a no-op rather than a hard failure, so the site keeps working without it.
 */
export async function rateLimit(
  name: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<{ success: boolean }> {
  const limiter = getLimiter(name, limit, windowSeconds);
  if (!limiter) return { success: true };
  const result = await limiter.limit(identifier);
  return { success: result.success };
}
