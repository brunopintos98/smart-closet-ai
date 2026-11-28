import { afterEach, describe, expect, it, vi } from "vitest";
import { dailyLimit, quotaBackend, quotaKey, QuotaUnavailableError, reserveDailySlot } from "./dailyQuota";

afterEach(() => vi.unstubAllEnvs());

describe("daily quota", () => {
  it("buckets by feature and UTC day", () => {
    expect(quotaKey("catalog", new Date("2026-11-27T23:59:00-03:00"))).toBe("catalog:2026-11-28");
    expect(quotaKey("recommend", new Date("2026-11-27T12:00:00Z"))).toBe("recommend:2026-11-27");
  });

  it("blocks once the limit is reached (memory backend in dev/test)", async () => {
    vi.stubEnv("CATALOG_DAILY_LIMIT", "3");
    const day = new Date("2030-01-01T10:00:00Z");
    const results = [];
    for (let i = 0; i < 4; i++) results.push((await reserveDailySlot("catalog", day)).allowed);
    expect(results).toEqual([true, true, true, false]);
  });

  it("counts each feature separately", async () => {
    vi.stubEnv("CATALOG_DAILY_LIMIT", "1");
    vi.stubEnv("RECOMMEND_DAILY_LIMIT", "1");
    const day = new Date("2030-03-01T10:00:00Z");
    expect((await reserveDailySlot("catalog", day)).allowed).toBe(true);
    expect((await reserveDailySlot("recommend", day)).allowed).toBe(true);
    expect((await reserveDailySlot("recommend", day)).allowed).toBe(false);
  });

  it("starts a new count the next day", async () => {
    vi.stubEnv("CATALOG_DAILY_LIMIT", "1");
    await reserveDailySlot("catalog", new Date("2030-02-01T10:00:00Z"));
    expect((await reserveDailySlot("catalog", new Date("2030-02-02T10:00:00Z"))).allowed).toBe(true);
  });

  it("fails closed in production without Redis", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("KV_REST_API_URL", "");
    expect(quotaBackend()).toBe("none");
    await expect(reserveDailySlot("recommend")).rejects.toBeInstanceOf(QuotaUnavailableError);
  });

  it("uses Redis when either variable pair is set", () => {
    vi.stubEnv("KV_REST_API_URL", "https://example.upstash.io");
    vi.stubEnv("KV_REST_API_TOKEN", "token");
    expect(quotaBackend()).toBe("redis");
  });

  it("reads each limit from the environment with safe defaults", () => {
    expect(dailyLimit("catalog")).toBe(300);
    expect(dailyLimit("recommend")).toBe(500);
    vi.stubEnv("RECOMMEND_DAILY_LIMIT", "50");
    expect(dailyLimit("recommend")).toBe(50);
    vi.stubEnv("RECOMMEND_DAILY_LIMIT", "abc");
    expect(dailyLimit("recommend")).toBe(500);
  });
});
