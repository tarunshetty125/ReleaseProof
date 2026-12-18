import { useParams } from "react-router-dom";

import { getRun } from "@/api/runs.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { CheckResultCard } from "@/components/runs/CheckResultCard.js";
import { VerdictSummary } from "@/components/runs/VerdictSummary.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

export function RunDetailPage() {
  const { runId = "" } = useParams();
  const { data, loading, error, refetch } = useAsyncData(
    (signal) => getRun(runId, signal),
    [runId],
  );
  if (loading) return <TableSkeleton />;
  if (error !== null) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data === null) return null;
  const run = data;
  return (
    <div className="space-y-5">
      <PageHeader
        title={`Verification ${run.releaseSnapshot.version}`}
        description={`${run.releaseSnapshot.environment} · ${run.releaseSnapshot.serviceId}`}
      />
      <VerdictSummary run={run} />
      <section aria-label="Check results" className="grid gap-4 lg:grid-cols-3">
        {run.checks.map((check) => (
          <CheckResultCard key={check.type} check={check} />
        ))}
      </section>
      <Card>
        <CardHeader>
          <CardTitle>Run metadata</CardTitle>
          <CardDescription>Immutable evidence captured for this execution.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-muted-foreground">Run ID</p>
            <p className="mt-1 font-mono text-xs">{run.id}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Started</p>
            <p className="mt-1">{new Date(run.startedAt).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Completed</p>
            <p className="mt-1">
              {run.completedAt === null
                ? "Still running"
                : new Date(run.completedAt).toLocaleString()}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
