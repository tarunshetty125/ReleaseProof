import type { RunDto } from "@releaseproof/contracts";

import { StatusBadge } from "@/components/common/StatusBadge.js";

export function VerdictSummary({ run }: { run: RunDto }) {
  return (
    <section aria-live="polite" className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Overall verdict
          </p>
          <div className="mt-2">
            <StatusBadge status={run.verdict ?? run.status} />
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          <p>Started {new Date(run.startedAt).toLocaleString()}</p>
          <p className="mt-1">Duration {run.durationMs ?? 0} ms</p>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        This verdict covers only the configured health, version, and configuration checks. It does
        not guarantee production safety.
      </p>
    </section>
  );
}
