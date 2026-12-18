import type { RunDto } from "@releaseproof/contracts";
import { Clock, ShieldAlert } from "lucide-react";

import { StatusBadge } from "@/components/common/StatusBadge.js";
import { Card, CardContent } from "@/components/ui/card.js";
import { cn } from "@/lib/utils.js";

export function VerdictSummary({ run }: { run: RunDto }) {
  const effectiveStatus = run.verdict ?? run.status;
  const passedCount = run.checks.filter((check) => check.status === "passed").length;
  const failedCount = run.checks.filter((check) => check.status === "failed").length;
  const errorCount = run.checks.filter((check) => check.status === "error").length;

  const borderClass =
    effectiveStatus === "passed"
      ? "border-success/35"
      : effectiveStatus === "failed"
        ? "border-destructive/35"
        : effectiveStatus === "error"
          ? "border-warning/35"
          : "border-primary/35";

  return (
    <section aria-live="polite">
      <Card className={cn("overflow-hidden", borderClass)}>
        <CardContent className="space-y-4 py-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Overall verdict
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <StatusBadge status={effectiveStatus} />
                <span className="text-xs text-muted-foreground tabular-nums">
                  {passedCount}/3 passed
                  {failedCount > 0 ? ` · ${failedCount} failed` : ""}
                  {errorCount > 0 ? ` · ${errorCount} error` : ""}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:text-right">
              <span className="inline-flex items-center gap-1.5 sm:justify-end">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Started {new Date(run.startedAt).toLocaleString()}
              </span>
              <span className="font-mono tabular-nums">Duration {run.durationMs ?? 0} ms</span>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-md border border-border bg-surface-subtle/60 px-3 py-2 text-xs text-muted-foreground">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>
              This verdict covers only the configured health, version, and configuration checks. It
              does not guarantee production safety.
            </p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
