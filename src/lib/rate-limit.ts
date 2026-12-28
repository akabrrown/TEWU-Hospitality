interface RateBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSec: number;
}

class MemoryRateLimiter {
  private buckets = new Map<string, RateBucket>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number
  ) {}

  consume(key: string): RateLimitResult {
    const now = Date.now();
    if (this.buckets.size > 2000) {
      for (const [k, v] of this.buckets) {
        if (v.resetAt <= now) this.buckets.delete(k);
      }
    }
    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return {
        allowed: true,
        limit: this.limit,
        remaining: this.limit - 1,
        resetSec: Math.ceil(this.windowMs / 1000),
      };
    }
    if (existing.count >= this.limit) {
      return {
        allowed: false,
        limit: this.limit,
        remaining: 0,
        resetSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }
    existing.count += 1;
    return {
      allowed: true,
      limit: this.limit,
      remaining: this.limit - existing.count,
      resetSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
}

export const authLimiter = new MemoryRateLimiter(15, 60_000);
export const searchLimiter = new MemoryRateLimiter(30, 60_000);
export const uploadLimiter = new MemoryRateLimiter(10, 60_000);
export const mutationLimiter = new MemoryRateLimiter(25, 60_000);
export const generalLimiter = new MemoryRateLimiter(120, 60_000);

export function rateLimitHeaders(res: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(res.limit),
    "X-RateLimit-Remaining": String(res.remaining),
    "X-RateLimit-Reset": String(res.resetSec),
    ...(res.allowed ? {} : { "Retry-After": String(res.resetSec) }),
  };
}

// In-flight deduplication lock for concurrent mutations
const inFlightLocks = new Map<string, Promise<unknown>>();

export async function withInFlightLock<T>(
  key: string,
  fn: () => Promise<T>
): Promise<T> {
  const existing = inFlightLocks.get(key);
  if (existing) {
    return existing as Promise<T>;
  }
  const promise = fn().finally(() => {
    inFlightLocks.delete(key);
  });
  inFlightLocks.set(key, promise);
  return promise;
}

// Lightweight zero-cost APM telemetry (Pillar D)
interface RouteStat {
  count: number;
  totalMs: number;
  maxMs: number;
  samples: number[];
}

const routeStats = new Map<string, RouteStat>();
const recentRequests: number[] = [];

export function recordRouteMetric(route: string, durationMs: number): void {
  const now = Date.now();
  recentRequests.push(now);
  while (recentRequests.length > 0 && (recentRequests[0] ?? 0) < now - 60_000) {
    recentRequests.shift();
  }
  const current = routeStats.get(route) ?? {
    count: 0,
    totalMs: 0,
    maxMs: 0,
    samples: [],
  };
  current.count += 1;
  current.totalMs += durationMs;
  current.maxMs = Math.max(current.maxMs, durationMs);
  current.samples.push(durationMs);
  if (current.samples.length > 100) current.samples.shift();
  routeStats.set(route, current);
}

export function getTelemetrySnapshot() {
  const now = Date.now();
  while (recentRequests.length > 0 && (recentRequests[0] ?? 0) < now - 60_000) {
    recentRequests.shift();
  }
  const mem = process.memoryUsage();
  const routes = Array.from(routeStats.entries())
    .map(([route, s]) => {
      const sorted = [...s.samples].sort((a, b) => a - b);
      const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
      return {
        route,
        count: s.count,
        avgMs: Math.round(s.totalMs / s.count),
        p95Ms: Math.round(p95),
        maxMs: Math.round(s.maxMs),
      };
    })
    .sort((a, b) => b.count - a.count);

  return {
    rpm: recentRequests.length,
    memoryMb: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
    },
    routes,
  };
}
