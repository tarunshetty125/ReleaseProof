import { Plus } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { listServices } from "@/api/services.api.js";
import { EmptyState } from "@/components/common/EmptyState.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { Pagination } from "@/components/common/Pagination.js";
import { ServiceTable } from "@/components/services/ServiceTable.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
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
              <Plus className="h-4 w-4" />
              Create service
            </Link>
          </Button>
        }
      />
      <div className="mb-4 max-w-sm">
        <Input
          aria-label="Search services"
          placeholder="Search services"
          value={search}
          onChange={(event) => update({ search: event.target.value, page: "1" })}
        />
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
              ? "Try a different search term."
              : "Create your first service to start verifying releases."
          }
          action={
            debouncedSearch ? undefined : (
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
