import { Plus, Search, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { listServices } from "@/api/services.api.js";
import { EmptyState } from "@/components/common/EmptyState.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { Pagination } from "@/components/common/Pagination.js";
import { ServiceTable } from "@/components/services/ServiceTable.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Select } from "@/components/ui/select.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";
import { useDebouncedValue } from "@/hooks/useDebouncedValue.js";

export function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const page = Number(searchParams.get("page") ?? "1");
  const limit = Number(searchParams.get("limit") ?? "20");
  const sort = searchParams.get("sort") ?? "-createdAt";
  const debouncedSearch = useDebouncedValue(search);
  const { data, loading, error, refetch } = useAsyncData(
    (signal) =>
      listServices(
        {
          page,
          limit,
          search: debouncedSearch || undefined,
          sort: sort as "name" | "-name" | "createdAt" | "-createdAt",
        },
        signal,
      ),
    [page, limit, debouncedSearch, sort],
  );

  const update = (next: Record<string, string>) => {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(next)) {
      if (value === "") params.delete(key);
      else params.set(key, value);
    }
    setSearchParams(params);
  };

  return (
    <div>
      <PageHeader
        title="Services"
        description="Register and manage the services you verify."
        actions={
          <Button asChild>
            <Link to="/services/new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create service
            </Link>
          </Button>
        }
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            aria-label="Search services"
            placeholder="Search services"
            value={search}
            className="pr-8 pl-9"
            onChange={(event) => update({ search: event.target.value, page: "1" })}
          />
          {search !== "" && (
            <button
              type="button"
              onClick={() => update({ search: "", page: "1" })}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="w-full sm:w-48">
          <Select
            aria-label="Sort services"
            value={sort}
            onChange={(event) => update({ sort: event.target.value, page: "1" })}
          >
            <option value="-createdAt">Newest first</option>
            <option value="createdAt">Oldest first</option>
            <option value="name">Name (A–Z)</option>
            <option value="-name">Name (Z–A)</option>
          </Select>
        </div>
      </div>
      {loading ? (
        <TableSkeleton />
      ) : error !== null ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data === null || data.data.length === 0 ? (
        <EmptyState
          title={debouncedSearch ? "No services match your search" : "No services yet"}
          description={
            debouncedSearch
              ? "Try a different search term or clear the filter."
              : "Create your first service to start verifying releases."
          }
          action={
            debouncedSearch ? (
              <Button variant="outline" onClick={() => update({ search: "", page: "1" })}>
                Clear search
              </Button>
            ) : (
              <Button asChild>
                <Link to="/services/new">Create service</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <ServiceTable services={data.data} />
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
