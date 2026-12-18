import { useParams } from "react-router-dom";

import { getService } from "@/api/services.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";
import { Link } from "react-router-dom";

export function ServiceDetailPage() {
  const { serviceId = "" } = useParams();
  const { data, loading, error, refetch } = useAsyncData(
    (signal) => getService(serviceId, signal),
    [serviceId],
  );
  if (loading) return <TableSkeleton />;
  if (error !== null) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data === null) return null;
  return (
    <div className="max-w-3xl">
      <PageHeader
        title={data.name}
        description={data.description ?? "No description provided."}
        actions={
          <Button asChild variant="outline">
            <Link to={`/services/${data.id}/edit`}>Edit service</Link>
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Service information</CardTitle>
          <CardDescription>Ownership and lifecycle details.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground">Service ID</p>
            <p className="mt-1 font-mono text-xs">{data.id}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Created</p>
            <p className="mt-1">{new Date(data.createdAt).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Last updated</p>
            <p className="mt-1">{new Date(data.updatedAt).toLocaleString()}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
