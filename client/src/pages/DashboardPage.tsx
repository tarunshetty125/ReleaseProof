import { Activity, Boxes, CheckCircle2, PackageCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { listReleases } from "@/api/releases.api.js";
import { listServices } from "@/api/services.api.js";
import { EmptyState } from "@/components/common/EmptyState.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ReleaseTable } from "@/components/releases/ReleaseTable.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: typeof Boxes;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between py-4">
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
        </div>
        <div className="rounded-md bg-surface-subtle p-2 text-muted-foreground">
          <Icon className="h-4 w-4" />
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { data, loading, error, refetch } = useAsyncData(async (signal) => {
    const [services, releases, passed, failed, verificationError, recent] = await Promise.all([
      listServices({ page: 1, limit: 1, sort: "-createdAt" }, signal),
      listReleases({ page: 1, limit: 1, sort: "-createdAt" }, signal),
      listReleases({ page: 1, limit: 1, sort: "-createdAt", verificationStatus: "passed" }, signal),
      listReleases({ page: 1, limit: 1, sort: "-createdAt", verificationStatus: "failed" }, signal),
      listReleases({ page: 1, limit: 1, sort: "-createdAt", verificationStatus: "error" }, signal),
      listReleases({ page: 1, limit: 5, sort: "-createdAt" }, signal),
    ]);
    return {
      services: services.meta.total,
      releases: releases.meta.total,
      passed: passed.meta.total,
      attention: failed.meta.total + verificationError.meta.total,
      recent: recent.data,
    };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Release readiness"
        description="Operational status from your actual services and latest verification runs."
        actions={
          <Button asChild>
            <Link to="/releases/new">Create release</Link>
          </Button>
        }
      />
      {loading ? (
        <TableSkeleton />
      ) : error !== null ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data === null ? null : (
        <>
          <section aria-label="Current totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Services" value={data.services} icon={Boxes} />
            <StatCard label="Releases" value={data.releases} icon={PackageCheck} />
            <StatCard label="Passing latest checks" value={data.passed} icon={CheckCircle2} />
            <StatCard label="Needs attention" value={data.attention} icon={Activity} />
          </section>
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">Recent releases</h2>
                <p className="text-sm text-muted-foreground">
                  Latest release activity, not an analytics estimate.
                </p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/releases">View all</Link>
              </Button>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState
                title="No releases yet"
                description="Create your first release to begin verifying health, version, and configuration."
                action={
                  <Button asChild>
                    <Link to="/releases/new">Create release</Link>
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
