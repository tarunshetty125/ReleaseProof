import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { getService, updateService } from "@/api/services.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ServiceForm } from "@/components/services/ServiceForm.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

export function ServiceEditPage() {
  const { serviceId = "" } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useAsyncData(
    (signal) => getService(serviceId, signal),
    [serviceId],
  );
  if (loading) return <TableSkeleton />;
  if (error !== null) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data === null) return null;
  return (
    <div className="max-w-2xl">
      <PageHeader
        title={`Edit ${data.name}`}
        description="Update the service name or description."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to={`/services/${serviceId}`}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to service
            </Link>
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Service identity</CardTitle>
          <CardDescription>Updated metadata applies across linked releases.</CardDescription>
        </CardHeader>
        <CardContent>
          <ServiceForm
            initialValues={{ name: data.name, description: data.description }}
            submitLabel="Save changes"
            onSubmit={async (input) => {
              await updateService(serviceId, input);
              toast.success("Service updated");
              navigate(`/services/${serviceId}`);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
