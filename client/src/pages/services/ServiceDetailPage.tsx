import { Copy, Plus } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import { listReleases } from "@/api/releases.api.js";
import { getService } from "@/api/services.api.js";
import { EmptyState } from "@/components/common/EmptyState.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ReleaseTable } from "@/components/releases/ReleaseTable.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

export function ServiceDetailPage() {
  const { serviceId = "" } = useParams();
  const serviceState = useAsyncData((signal) => getService(serviceId, signal), [serviceId]);
  const releasesState = useAsyncData(
    (signal) => listReleases({ serviceId, page: 1, limit: 20, sort: "-createdAt" }, signal),
    [serviceId],
  );

  if (serviceState.loading) return <TableSkeleton />;
  if (serviceState.error !== null) {
    return <ErrorState error={serviceState.error} onRetry={() => void serviceState.refetch()} />;
  }
  if (serviceState.data === null) return null;

  const service = serviceState.data;

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(service.id);
      toast.success("Service ID copied");
    } catch {
      toast.error("Unable to copy Service ID");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={service.name}
        description={service.description ?? "No description provided."}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to={`/services/${service.id}/edit`}>Edit service</Link>
            </Button>
            <Button asChild>
              <Link to={`/releases/new?serviceId=${service.id}`}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create release
              </Link>
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Service information</CardTitle>
          <CardDescription>Ownership and lifecycle details.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Service ID</p>
            <div className="mt-1 flex items-center gap-2">
              <p className="truncate font-mono text-xs text-foreground">{service.id}</p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => void copyId()}
                aria-label="Copy service ID"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Created</p>
            <p className="mt-1 text-foreground">{new Date(service.createdAt).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Last updated</p>
            <p className="mt-1 text-foreground">{new Date(service.updatedAt).toLocaleString()}</p>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Service releases
            </h2>
            <p className="text-sm text-muted-foreground">
              Verification contracts scoped to {service.name}.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to={`/releases?serviceId=${service.id}`}>Open in Releases</Link>
          </Button>
        </div>
        {releasesState.loading ? (
          <TableSkeleton />
        ) : releasesState.error !== null ? (
          <ErrorState error={releasesState.error} onRetry={() => void releasesState.refetch()} />
        ) : releasesState.data === null || releasesState.data.data.length === 0 ? (
          <EmptyState
            title="No releases for this service yet"
            description="Define a target endpoint and required configuration keys to run verification."
            action={
              <Button asChild variant="outline">
                <Link to={`/releases/new?serviceId=${service.id}`}>Add release contract</Link>
              </Button>
            }
          />
        ) : (
          <ReleaseTable releases={releasesState.data.data} />
        )}
      </section>
    </div>
  );
}
