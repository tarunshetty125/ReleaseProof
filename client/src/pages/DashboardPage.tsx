import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  PackageCheck,
  Plus,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";

import { listReleases } from "@/api/releases.api.js";
import { listServices } from "@/api/services.api.js";
import { EmptyState } from "@/components/common/EmptyState.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { StatusBadge } from "@/components/common/StatusBadge.js";
import { ReleaseTable } from "@/components/releases/ReleaseTable.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";
import { cn } from "@/lib/utils.js";

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  hint: string;
  icon: typeof Boxes;
  tone?: "default" | "success" | "warning" | "primary";
}) {
  const toneClasses = {
    default: "bg-surface-subtle text-muted-foreground",
    primary: "bg-primary-subtle text-primary-text",
    success: "bg-success-subtle text-success",
    warning: "bg-warning-subtle text-warning",
  }[tone];

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </div>
        <div className={cn("rounded-md p-2", toneClasses)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { data, loading, error, refetch } = useAsyncData(async (signal) => {
    const [services, releases, passed, failed, verificationError, running, unverified, recent] =
      await Promise.all([
        listServices({ page: 1, limit: 1, sort: "-createdAt" }, signal),
        listReleases({ page: 1, limit: 1, sort: "-createdAt" }, signal),
        listReleases(
          { page: 1, limit: 1, sort: "-createdAt", verificationStatus: "passed" },
          signal,
        ),
        listReleases(
          { page: 1, limit: 1, sort: "-createdAt", verificationStatus: "failed" },
          signal,
        ),
        listReleases(
          { page: 1, limit: 1, sort: "-createdAt", verificationStatus: "error" },
          signal,
        ),
        listReleases(
          { page: 1, limit: 1, sort: "-createdAt", verificationStatus: "running" },
          signal,
        ),
        listReleases(
          { page: 1, limit: 1, sort: "-createdAt", verificationStatus: "unverified" },
          signal,
        ),
        listReleases({ page: 1, limit: 6, sort: "-createdAt" }, signal),
      ]);
    return {
      services: services.meta.total,
      releases: releases.meta.total,
      passed: passed.meta.total,
      failed: failed.meta.total,
      verificationError: verificationError.meta.total,
      running: running.meta.total,
      unverified: unverified.meta.total,
      attention: failed.meta.total + verificationError.meta.total,
      recent: recent.data,
    };
  }, []);

  const totalReleases = data?.releases ?? 0;
  const distribution =
    data === null
      ? []
      : [
          {
            key: "passed",
            label: "Passed",
            count: data.passed,
            barClass: "bg-success",
            dotClass: "bg-success",
          },
          {
            key: "failed",
            label: "Failed",
            count: data.failed,
            barClass: "bg-destructive",
            dotClass: "bg-destructive",
          },
          {
            key: "error",
            label: "Error",
            count: data.verificationError,
            barClass: "bg-warning",
            dotClass: "bg-warning",
          },
          {
            key: "running",
            label: "Running",
            count: data.running,
            barClass: "bg-primary",
            dotClass: "bg-primary",
          },
          {
            key: "unverified",
            label: "Unverified",
            count: data.unverified,
            barClass: "bg-muted-foreground/40",
            dotClass: "bg-muted-foreground/60",
          },
        ];

  const recentRuns =
    data?.recent.filter(
      (release): release is typeof release & { latestRun: NonNullable<typeof release.latestRun> } =>
        release.latestRun !== null,
    ) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Release readiness"
        description="Operational status from your actual services and latest verification runs."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/services/new">New service</Link>
            </Button>
            <Button asChild>
              <Link to="/releases/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create release
              </Link>
            </Button>
          </>
        }
      />
      {loading ? (
        <TableSkeleton />
      ) : error !== null ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data === null ? null : (
        <>
          <section aria-label="Current totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Services"
              value={data.services}
              hint="Registered service boundaries"
              icon={Boxes}
              tone="primary"
            />
            <StatCard
              label="Releases"
              value={data.releases}
              hint="Target contracts configured"
              icon={PackageCheck}
            />
            <StatCard
              label="Passing latest checks"
              value={data.passed}
              hint={
                totalReleases > 0
                  ? `${Math.round((data.passed / totalReleases) * 100)}% of tracked releases`
                  : "Awaiting first verified release"
              }
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Needs attention"
              value={data.attention}
              hint={`${data.failed} failed · ${data.verificationError} error`}
              icon={data.attention > 0 ? AlertTriangle : Activity}
              tone={data.attention > 0 ? "warning" : "default"}
            />
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                <div>
                  <CardTitle>Readiness distribution</CardTitle>
                  <CardDescription>
                    Breakdown of tracked releases by persisted verification status.
                  </CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/releases">
                    Filter releases
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle"
                  aria-hidden="true"
                >
                  {totalReleases === 0 ? (
                    <div className="h-full w-full bg-border/60" />
                  ) : (
                    distribution.map((bucket) =>
                      bucket.count > 0 ? (
                        <div
                          key={bucket.key}
                          className={cn("h-full transition-all", bucket.barClass)}
                          style={{ width: `${(bucket.count / totalReleases) * 100}%` }}
                          title={`${bucket.label}: ${bucket.count}`}
                        />
                      ) : null,
                    )
                  )}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {distribution.map((bucket) => (
                    <Link
                      key={bucket.key}
                      to={`/releases?verificationStatus=${bucket.key}`}
                      className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs transition-colors hover:bg-surface-subtle"
                    >
                      <span className="flex items-center gap-2 font-medium text-foreground">
                        <span
                          className={cn("h-2 w-2 rounded-full", bucket.dotClass)}
                          aria-hidden="true"
                        />
                        {bucket.label}
                      </span>
                      <span className="text-muted-foreground tabular-nums">{bucket.count}</span>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                <div>
                  <CardTitle>Recent verification activity</CardTitle>
                  <CardDescription>
                    Latest persisted run outcomes from recent releases.
                  </CardDescription>
                </div>
                {data.attention > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-destructive">
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {data.attention} blocked
                  </span>
                )}
              </CardHeader>
              <CardContent>
                {recentRuns.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No verification runs have executed yet. Open a release to run checks.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {recentRuns.slice(0, 4).map((release) => (
                      <li key={release.latestRun.id} className="py-2.5 first:pt-0 last:pb-0">
                        <Link
                          to={`/runs/${release.latestRun.id}`}
                          className="flex items-center justify-between gap-3 rounded-md px-1.5 py-1 transition-colors hover:bg-surface-subtle"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {release.service.name}{" "}
                              <span className="font-mono text-xs text-muted-foreground">
                                {release.version}
                              </span>
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground capitalize">
                              {release.environment} ·{" "}
                              {new Date(release.latestRun.startedAt).toLocaleString()}
                            </p>
                          </div>
                          <StatusBadge
                            status={release.latestRun.verdict ?? release.latestRun.status}
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <section>
            <div className="mb-3.5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Recent releases
                </h2>
                <p className="text-sm text-muted-foreground">
                  Latest release contracts ordered by creation time.
                </p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/releases">
                  View all
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState
                title="No releases yet"
                description={
                  data.services === 0
                    ? "Start by registering a service, then create a release contract to verify."
                    : "Create your first release to begin verifying health, version, and configuration."
                }
                action={
                  <Button asChild>
                    <Link to={data.services === 0 ? "/services/new" : "/releases/new"}>
                      {data.services === 0 ? "Register first service" : "Add first release"}
                    </Link>
                  </Button>
                }
              />
            ) : (
              <ReleaseTable releases={data.recent} />
            )}
          </section>
        </>
      )}
    </div>
  );
}
