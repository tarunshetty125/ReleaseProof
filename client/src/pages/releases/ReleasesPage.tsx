import { Plus, RotateCcw, Search } from "lucide-react";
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
import { Select } from "@/components/ui/select.js";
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

  const hasActiveFilters =
    search !== "" ||
    serviceId !== undefined ||
    environment !== undefined ||
    verificationStatus !== undefined ||
    sort !== "-createdAt";

  return (
    <div>
      <PageHeader
        title="Releases"
        description="Review readiness, target contracts, and verification evidence."
        actions={
          <Button asChild>
            <Link to="/releases/new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create release
            </Link>
          </Button>
        }
      />
      <div className="mb-5 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              aria-label="Search releases"
              placeholder="Search versions"
              value={search}
              className="pl-9"
              onChange={(event) => update({ search: event.target.value, page: "1" })}
            />
          </div>
          <Select
            aria-label="Filter by service"
            value={serviceId ?? ""}
            onChange={(event) => update({ serviceId: event.target.value, page: "1" })}
          >
            <option value="">All services</option>
            {services.data?.data.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by environment"
            value={environment ?? ""}
            onChange={(event) => update({ environment: event.target.value, page: "1" })}
          >
            <option value="">All environments</option>
            <option value="development">Development</option>
            <option value="staging">Staging</option>
            <option value="production">Production</option>
          </Select>
          <Select
            aria-label="Filter by readiness"
            value={verificationStatus ?? ""}
            onChange={(event) => update({ verificationStatus: event.target.value, page: "1" })}
          >
            <option value="">All readiness states</option>
            <option value="unverified">Unverified</option>
            <option value="running">Running</option>
            <option value="passed">Passed</option>
            <option value="failed">Failed</option>
            <option value="error">Error</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground tabular-nums">
            {data !== null && !loading
              ? `${data.meta.total} release${data.meta.total === 1 ? "" : "s"} matched`
              : "Loading releases…"}
          </p>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setSearchParams({})}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset filters
              </Button>
            )}
            <div className="w-40">
              <Select
                aria-label="Sort releases"
                value={sort}
                className="h-8 text-xs"
                onChange={(event) => update({ sort: event.target.value, page: "1" })}
              >
                <option value="-createdAt">Newest first</option>
                <option value="createdAt">Oldest first</option>
                <option value="version">Version (A–Z)</option>
                <option value="-version">Version (Z–A)</option>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : error !== null ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data === null || data.data.length === 0 ? (
        <EmptyState
          title="No releases found"
          description={
            hasActiveFilters
              ? "No releases matched the active filters. Reset filters or create a new release."
              : "Create a release to start collecting health, version, and configuration evidence."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={() => setSearchParams({})}>
                Reset filters
              </Button>
            ) : (
              <Button asChild>
                <Link to="/releases/new">Create release</Link>
              </Button>
            )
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
