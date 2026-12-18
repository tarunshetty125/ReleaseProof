import { Plus } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { listReleases } from "@/api/releases.api.js";
import { listServices } from "@/api/services.api.js";
import { EmptyState } from "@/components/common/EmptyState.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { Pagination } from "@/components/common/Pagination.js";
import { ReleaseTable } from "@/components/releases/ReleaseTable.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";
import { useDebouncedValue } from "@/hooks/useDebouncedValue.js";

export function ReleasesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const serviceId = searchParams.get("serviceId") ?? undefined;
  const environment = searchParams.get("environment") ?? undefined;
  const verificationStatus = searchParams.get("verificationStatus") ?? undefined;
  const page = Number(searchParams.get("page") ?? "1");
  const limit = Number(searchParams.get("limit") ?? "20");
  const sort = searchParams.get("sort") ?? "-createdAt";
  const debouncedSearch = useDebouncedValue(search);
  const services = useAsyncData(
    (signal) => listServices({ page: 1, limit: 50, sort: "name" }, signal),
    [],
  );
  const { data, loading, error, refetch } = useAsyncData(
    (signal) =>
      listReleases(
        {
          page,
          limit,
          sort: sort as "createdAt" | "-createdAt" | "version" | "-version",
          ...(serviceId === undefined ? {} : { serviceId }),
          ...(environment === undefined
            ? {}
            : { environment: environment as "development" | "staging" | "production" }),
          ...(verificationStatus === undefined
            ? {}
            : {
                verificationStatus: verificationStatus as
                  "unverified" | "running" | "passed" | "failed" | "error",
              }),
          ...(debouncedSearch === "" ? {} : { search: debouncedSearch }),
        },
        signal,
      ),
    [page, limit, sort, serviceId, environment, verificationStatus, debouncedSearch],
  );

  const update = (next: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined || value === "") params.delete(key);
      else params.set(key, value);
    }
    setSearchParams(params);
  };

  return (
    <div>
      <PageHeader
        title="Releases"
        description="Review readiness, targets, and verification evidence."
        actions={
          <Button asChild>
            <Link to="/releases/new">
              <Plus className="h-4 w-4" />
              Create release
            </Link>
          </Button>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          aria-label="Search releases"
          placeholder="Search versions"
          value={search}
          onChange={(event) => update({ search: event.target.value, page: "1" })}
        />
        <select
          aria-label="Filter by service"
          className="h-10 rounded-md border border-border bg-surface px-3 text-sm"
          value={serviceId ?? ""}
          onChange={(event) => update({ serviceId: event.target.value, page: "1" })}
        >
          <option value="">All services</option>
          {services.data?.data.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by environment"
          className="h-10 rounded-md border border-border bg-surface px-3 text-sm"
          value={environment ?? ""}
          onChange={(event) => update({ environment: event.target.value, page: "1" })}
        >
          <option value="">All environments</option>
          <option value="development">Development</option>
          <option value="staging">Staging</option>
          <option value="production">Production</option>
        </select>
        <select
          aria-label="Filter by readiness"
          className="h-10 rounded-md border border-border bg-surface px-3 text-sm"
          value={verificationStatus ?? ""}
          onChange={(event) => update({ verificationStatus: event.target.value, page: "1" })}
        >
          <option value="">All readiness states</option>
          <option value="unverified">Unverified</option>
          <option value="running">Running</option>
          <option value="passed">Passed</option>
          <option value="failed">Failed</option>
          <option value="error">Error</option>
        </select>
      </div>
      {loading ? (
        <TableSkeleton />
      ) : error !== null ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data === null || data.data.length === 0 ? (
        <EmptyState
          title="No releases found"
          description="Create a release to start collecting health, version, and configuration evidence."
          action={
            <Button asChild>
              <Link to="/releases/new">Create release</Link>
            </Button>
          }
        />
      ) : (
        <>
          <ReleaseTable releases={data.data} />
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            hasPrevious={data.meta.hasPrevious}
            hasNext={data.meta.hasNext}
            onPageChange={(nextPage) => update({ page: String(nextPage) })}
          />
        </>
      )}
    </div>
  );
}
