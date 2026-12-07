import { describe, it, expect } from "vitest";
import { crawlCoverage, limitShortfall } from "../crawl-coverage";

describe("crawlCoverage", () => {
  it("returns unknown state when total is not yet fetched", () => {
    expect(crawlCoverage(1000, null)).toEqual({
      crawled: 1000,
      total: null,
      missing: 0,
      percent: null,
      isIncomplete: false,
    });
    expect(crawlCoverage(1000, undefined).total).toBeNull();
  });

  it("flags an incomplete crawl when the limit was hit", () => {
    const c = crawlCoverage(1000, 1126);
    expect(c.missing).toBe(126);
    expect(c.percent).toBe(89);
    expect(c.isIncomplete).toBe(true);
  });

  it("reports a complete crawl when everything was captured", () => {
    const c = crawlCoverage(340, 340);
    expect(c.missing).toBe(0);
    expect(c.percent).toBe(100);
    expect(c.isIncomplete).toBe(false);
  });

  it("never reports negative missing or >100% when crawled exceeds total", () => {
    // /map can under-count vs a deeper crawl; guard against odd numbers.
    const c = crawlCoverage(1200, 1126);
    expect(c.missing).toBe(0);
    expect(c.percent).toBe(100);
    expect(c.isIncomplete).toBe(false);
  });

  it("handles a zero total without dividing by zero", () => {
    expect(crawlCoverage(0, 0)).toMatchObject({ percent: 100, missing: 0 });
  });
});

describe("limitShortfall", () => {
  it("is zero when total is unknown", () => {
    expect(limitShortfall(1000, null)).toBe(0);
  });

  it("is zero when the limit already covers the site", () => {
    expect(limitShortfall(1000, 800)).toBe(0);
    expect(limitShortfall(1000, 1000)).toBe(0);
  });

  it("returns how many URLs the limit would miss", () => {
    expect(limitShortfall(1000, 1126)).toBe(126);
  });
});
