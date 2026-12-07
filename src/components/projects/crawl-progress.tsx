"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { startProjectCrawl, pollCrawlStatus, refreshTotalUrlCount } from "@/actions/projects";
import { crawlCoverage, limitShortfall } from "@/lib/crawl-coverage";
import { Loader2, AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";

interface CrawlProgressProps {
  projectId: string;
  initialStatus: string;
  pageCount: number;
  pageLimit: number | null;
  totalUrlCount: number | null;
}

export function CrawlProgress({
  projectId,
  initialStatus,
  pageCount,
  pageLimit,
  totalUrlCount: initialTotalUrlCount,
}: CrawlProgressProps) {
  const [status, setStatus] = useState(initialStatus);
  const [total, setTotal] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [totalUrlCount, setTotalUrlCount] = useState(initialTotalUrlCount);
  const [countLoading, setCountLoading] = useState(false);
  const [countError, setCountError] = useState<string | null>(null);

  const isCrawling = status === "crawling";
  const canStartCrawl = status === "created" || status === "crawl_failed";
  const isCrawled = !canStartCrawl && !isCrawling;

  useEffect(() => {
    if (!isCrawling) return;

    const interval = setInterval(() => {
      pollCrawlStatus(projectId)
        .then((result) => {
          setStatus(result.status);
          setTotal(result.total);
          setCompleted(result.completed);
        })
        .catch((err) => setError(String(err)));
    }, 5000);

    return () => clearInterval(interval);
  }, [isCrawling, projectId]);

  // Before a crawl, fetch the site's true URL count once so we can warn if the
  // configured limit is too low. Runs on mount when we don't already have it.
  useEffect(() => {
    if (!canStartCrawl || totalUrlCount != null || countLoading) return;
    fetchCount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canStartCrawl]);

  function fetchCount() {
    setCountError(null);
    setCountLoading(true);
    refreshTotalUrlCount(projectId)
      .then((result) => {
        if (result.total != null) setTotalUrlCount(result.total);
        else setCountError(result.error ?? "Could not fetch URL count");
      })
      .catch((err) => setCountError(String(err)))
      .finally(() => setCountLoading(false));
  }

  function handleStartCrawl() {
    setError(null);
    startTransition(async () => {
      try {
        await startProjectCrawl(projectId);
        setStatus("crawling");
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  }

  const shortfall = limitShortfall(pageLimit ?? 0, totalUrlCount);
  const coverage = crawlCoverage(pageCount, totalUrlCount);

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {canStartCrawl && (
        <div className="rounded-lg border p-6 text-center space-y-3">
          <p className="text-muted-foreground">
            {status === "crawl_failed"
              ? "The previous crawl failed. You can retry."
              : "Ready to crawl. Click below to start discovering pages."}
          </p>

          {/* True site size + limit warning */}
          <div className="text-sm text-muted-foreground">
            {countLoading ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Checking how many URLs this site has…
              </span>
            ) : totalUrlCount != null ? (
              <span>
                This site has <strong className="text-foreground tabular-nums">{totalUrlCount.toLocaleString()}</strong> discoverable URLs
                {pageLimit != null && (
                  <> · your page limit is <strong className="text-foreground tabular-nums">{pageLimit.toLocaleString()}</strong></>
                )}
              </span>
            ) : countError ? (
              <span className="inline-flex items-center gap-1.5">
                Couldn&apos;t fetch URL count.
                <button onClick={fetchCount} className="underline hover:text-foreground">Retry</button>
              </span>
            ) : null}
          </div>

          {shortfall > 0 && (
            <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900 text-left flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
              <span>
                Your limit of <strong className="tabular-nums">{pageLimit!.toLocaleString()}</strong> won&apos;t cover the whole site —
                about <strong className="tabular-nums">{shortfall.toLocaleString()}</strong> URLs will be missed.
                Increase the page limit in <strong>project settings</strong> before crawling to capture everything.
              </span>
            </div>
          )}

          <Button onClick={handleStartCrawl} disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Starting...
              </>
            ) : status === "crawl_failed" ? (
              "Retry Crawl"
            ) : (
              "Start Crawl"
            )}
          </Button>
        </div>
      )}

      {isCrawling && (
        <div className="rounded-lg border p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>
              Discovering pages...
              {total > 0 && (
                <span className="ml-1.5 text-muted-foreground">
                  ({completed}/{total})
                </span>
              )}
            </span>
          </div>
          {total > 0 && (
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${Math.min(100, (completed / total) * 100)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {isCrawled && pageCount > 0 && (
        <div className="space-y-3">
          {/* Coverage indicator: crawled vs true site size */}
          {coverage.isIncomplete ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
                <div className="text-sm text-amber-900">
                  <p>
                    Crawl incomplete — captured{" "}
                    <strong className="tabular-nums">{coverage.crawled.toLocaleString()}</strong> of{" "}
                    <strong className="tabular-nums">{coverage.total!.toLocaleString()}</strong> URLs
                    {coverage.percent != null && <> ({coverage.percent}%)</>}.
                    The page limit cut off about{" "}
                    <strong className="tabular-nums">{coverage.missing.toLocaleString()}</strong> pages.
                  </p>
                </div>
              </div>
              <RefreshCountButton loading={countLoading} onClick={fetchCount} />
            </div>
          ) : (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-green-600" />
                <div className="text-sm text-green-900">
                  <p>
                    <strong>{pageCount.toLocaleString()} pages</strong> discovered
                    {totalUrlCount != null ? (
                      <> — full site coverage ({totalUrlCount.toLocaleString()} URLs).</>
                    ) : (
                      <>.</>
                    )}{" "}
                    Go to the <strong>Analysis</strong> tab to classify templates and score content tiers.
                  </p>
                  {totalUrlCount == null && (
                    <div className="mt-2">
                      <RefreshCountButton
                        loading={countLoading}
                        onClick={fetchCount}
                        label="Check total site URLs"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          {countError && (
            <p className="text-xs text-destructive">Couldn&apos;t fetch URL count: {countError}</p>
          )}
        </div>
      )}
    </div>
  );
}

function RefreshCountButton({
  loading,
  onClick,
  label = "Refresh URL count",
}: {
  loading: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <RefreshCw className="h-3.5 w-3.5" />
      )}
      {label}
    </button>
  );
}
