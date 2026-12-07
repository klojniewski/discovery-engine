/**
 * Crawl coverage helpers: compare how many pages we actually crawled against the
 * true number of URLs the site exposes (fetched via Firecrawl /map). Used to warn
 * before a crawl (limit too low) and to show a completeness indicator afterwards.
 */

export interface CrawlCoverage {
  crawled: number;
  /** True site URL count from Firecrawl /map, or null when not yet fetched. */
  total: number | null;
  /** How many URLs we didn't crawl. 0 when total is unknown. */
  missing: number;
  /** 0–100, or null when total is unknown. */
  percent: number | null;
  /** True only when we know the total and crawled fewer than that. */
  isIncomplete: boolean;
}

export function crawlCoverage(
  crawled: number,
  total: number | null | undefined
): CrawlCoverage {
  if (total == null) {
    return { crawled, total: null, missing: 0, percent: null, isIncomplete: false };
  }

  const missing = Math.max(0, total - crawled);
  const percent = total > 0 ? Math.min(100, Math.round((crawled / total) * 100)) : 100;

  return { crawled, total, missing, percent, isIncomplete: crawled < total };
}

/**
 * How many URLs the configured page limit would leave uncrawled.
 * Returns 0 when the total is unknown or the limit already covers the site.
 */
export function limitShortfall(
  limit: number,
  total: number | null | undefined
): number {
  if (total == null) return 0;
  return Math.max(0, total - limit);
}
