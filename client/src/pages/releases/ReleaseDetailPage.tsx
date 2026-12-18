import { ArrowUpRight, Copy, ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import { getRelease } from "@/api/releases.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { StatusBadge } from "@/components/common/StatusBadge.js";
import { RunConfigurationDialog } from "@/components/runs/RunConfigurationDialog.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

function joinTargetUrl(baseUrl: string, path: string): string {
  const normalizedBase = baseUrl.replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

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

  const copyValue = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}`);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${release.service.name} ${release.version}`}
        description={`${release.environment} release contract and readiness evidence.`}
        meta={
          <>
            <StatusBadge status={release.verificationStatus} />
            <Badge variant="default" className="capitalize">
              {release.environment}
            </Badge>
            <Link
              to={`/services/${release.service.id}`}
              className="text-xs font-medium text-primary-text hover:underline"
            >
              View service
            </Link>
          </>
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link to={`/releases/${release.id}/edit`}>Edit release</Link>
            </Button>
            <RunConfigurationDialog
              releaseId={release.id}
              requiredConfigKeys={release.requiredConfigKeys}
            />
          </>
        }
      />

      <Tabs defaultValue="contract">
        <TabsList>
          <TabsTrigger value="contract">Contract &amp; configuration</TabsTrigger>
          <TabsTrigger value="preview">Probe preview</TabsTrigger>
        </TabsList>

        <TabsContent value="contract">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
                <div>
                  <CardTitle>Target contract</CardTitle>
                  <CardDescription>Validated by the backend before persistence.</CardDescription>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void copyValue(release.target.baseUrl, "Base URL")}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy URL
                </Button>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Base URL</p>
                  <p className="mt-1 rounded-md border border-border bg-surface-subtle px-3 py-2 font-mono text-xs break-all text-foreground">
                    {release.target.baseUrl}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <p className="text-xs text-muted-foreground">Health path</p>
                    <p className="mt-1 font-mono text-xs text-foreground">
                      {release.target.healthPath}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Expected status</p>
                    <p className="mt-1 font-mono text-xs text-foreground tabular-nums">
                      HTTP {release.target.expectedHealthStatus}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Version path</p>
                    <p className="mt-1 font-mono text-xs text-foreground">
                      {release.target.versionPath}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Version field</p>
                    <p className="mt-1 font-mono text-xs text-foreground">
                      {release.target.versionField}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
                <div>
                  <CardTitle>Required configuration</CardTitle>
                  <CardDescription>
                    Keys required at execution time; values are supplied per run.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    void copyValue(release.requiredConfigKeys.join("\n"), "Configuration keys")
                  }
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy keys
                </Button>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {release.requiredConfigKeys.map((key) => (
                    <li
                      key={key}
                      className="flex items-center justify-between rounded-md border border-border bg-surface-subtle px-3 py-2 font-mono text-xs text-foreground"
                    >
                      <span>{key}</span>
                      <span className="font-sans text-[11px] text-muted-foreground">Required</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="preview">
          <Card>
            <CardHeader>
              <CardTitle>Resolved probe targets</CardTitle>
              <CardDescription>
                Derived from the persisted target contract without executing checks.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">Health probe</p>
                  <p className="mt-1 font-mono text-xs break-all text-foreground">
                    GET {joinTargetUrl(release.target.baseUrl, release.target.healthPath)}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Expects HTTP {release.target.expectedHealthStatus} within the 4s check deadline.
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">Version probe</p>
                  <p className="mt-1 font-mono text-xs break-all text-foreground">
                    GET {joinTargetUrl(release.target.baseUrl, release.target.versionPath)}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Extracts <span className="font-mono">{release.target.versionField}</span> and
                    compares against <span className="font-mono">{release.version}</span>.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border border-border px-3.5 py-2.5 text-xs text-muted-foreground">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <span>
                  Backend target transport disables redirects, pins public DNS IP answers, and caps
                  probe payloads at 64 KB.
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {release.latestRun !== null && (
        <Card>
          <CardHeader>
            <CardTitle>Latest verification</CardTitle>
            <CardDescription>Actual persisted run summary.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <StatusBadge status={release.latestRun.verdict ?? release.latestRun.status} />
              <span className="text-muted-foreground">
                Started {new Date(release.latestRun.startedAt).toLocaleString()} ·{" "}
                <span className="tabular-nums">{release.latestRun.durationMs ?? 0} ms</span>
              </span>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to={`/runs/${release.latestRun.id}`}>
                View evidence
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
