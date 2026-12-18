import { Link, useParams } from "react-router-dom";

import { getRelease } from "@/api/releases.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { StatusBadge } from "@/components/common/StatusBadge.js";
import { RunConfigurationDialog } from "@/components/runs/RunConfigurationDialog.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

export function ReleaseDetailPage() {
  const { releaseId = "" } = useParams();
  const { data, loading, error, refetch } = useAsyncData(
    (signal) => getRelease(releaseId, signal),
    [releaseId],
  );
  if (loading) return <TableSkeleton />;
  if (error !== null) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data === null) return null;

  const release = data;
  return (
    <div className="space-y-5">
      <PageHeader
        title={`${release.service.name} ${release.version}`}
        description={`${release.environment} release contract and readiness evidence.`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to={`/releases/${release.id}/edit`}>Edit release</Link>
            </Button>
            <RunConfigurationDialog releaseId={release.id} />
          </>
        }
      />
      <div className="flex items-center gap-3">
        <StatusBadge status={release.verificationStatus} />
        <span className="text-sm text-muted-foreground">Latest verification status</span>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Target contract</CardTitle>
            <CardDescription>Validated by the backend before persistence.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-muted-foreground">Base URL</p>
              <p className="mt-1 break-all font-mono text-xs">{release.target.baseUrl}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-muted-foreground">Health path</p>
                <p className="mt-1 font-mono">{release.target.healthPath}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Expected status</p>
                <p className="mt-1 font-mono">{release.target.expectedHealthStatus}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Version path</p>
                <p className="mt-1 font-mono">{release.target.versionPath}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Version field</p>
                <p className="mt-1 font-mono">{release.target.versionField}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Required configuration</CardTitle>
            <CardDescription>
              Keys required at execution time; values are supplied per run.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {release.requiredConfigKeys.map((key) => (
                <li key={key} className="rounded-md bg-surface-subtle px-3 py-2 font-mono text-xs">
                  {key}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      {release.latestRun !== null && (
        <Card>
          <CardHeader>
            <CardTitle>Latest verification</CardTitle>
            <CardDescription>Actual persisted run summary.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="text-sm text-muted-foreground">
              Started {new Date(release.latestRun.startedAt).toLocaleString()} ·{" "}
              {release.latestRun.durationMs ?? 0} ms
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to={`/runs/${release.latestRun.id}`}>View evidence</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
