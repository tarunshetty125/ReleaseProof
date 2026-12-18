import { ArrowLeft, Copy } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import { getRun } from "@/api/runs.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { StatusBadge } from "@/components/common/StatusBadge.js";
import { CheckResultCard } from "@/components/runs/CheckResultCard.js";
import { VerdictSummary } from "@/components/runs/VerdictSummary.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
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

  const copyRunId = async () => {
    try {
      await navigator.clipboard.writeText(run.id);
      toast.success("Run ID copied");
    } catch {
      toast.error("Unable to copy Run ID");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Verification ${run.releaseSnapshot.version}`}
        description={`${run.releaseSnapshot.environment} · ${run.releaseSnapshot.serviceId}`}
        meta={
          <>
            <StatusBadge status={run.verdict ?? run.status} />
            <Badge variant="default" className="capitalize">
              {run.releaseSnapshot.environment}
            </Badge>
          </>
        }
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => void copyRunId()}>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Run ID
            </Button>
            <Button asChild variant="outline">
              <Link to={`/releases/${run.release}`}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to release
              </Link>
            </Button>
          </>
        }
      />

      <VerdictSummary run={run} />

      <section aria-label="Check results" className="space-y-3.5">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">Check results</h2>
          <p className="text-sm text-muted-foreground">
            Health probe, version match, and required configuration evaluation.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {run.checks.map((check) => (
            <CheckResultCard key={check.type} check={check} />
          ))}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Run metadata</CardTitle>
          <CardDescription>Immutable evidence captured for this execution.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Run ID</p>
              <p className="mt-1 font-mono text-xs break-all text-foreground">{run.id}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Started</p>
              <p className="mt-1 text-foreground">{new Date(run.startedAt).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Completed</p>
              <p className="mt-1 text-foreground">
                {run.completedAt === null
                  ? "Still running"
                  : new Date(run.completedAt).toLocaleString()}
              </p>
            </div>
          </div>
          <div className="border-t border-border pt-4">
            <p className="text-xs font-medium text-muted-foreground">Captured target snapshot</p>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">Base URL</p>
                <p className="mt-0.5 font-mono text-xs break-all text-foreground">
                  {run.releaseSnapshot.target.baseUrl}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Health endpoint</p>
                <p className="mt-0.5 font-mono text-xs text-foreground">
                  {run.releaseSnapshot.target.healthPath} (HTTP{" "}
                  {run.releaseSnapshot.target.expectedHealthStatus})
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Version endpoint</p>
                <p className="mt-0.5 font-mono text-xs text-foreground">
                  {run.releaseSnapshot.target.versionPath} (
                  {run.releaseSnapshot.target.versionField})
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Required keys</p>
                <p className="mt-0.5 font-mono text-xs text-foreground">
                  {run.releaseSnapshot.requiredConfigKeys.join(", ")}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
