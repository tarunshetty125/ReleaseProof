import { useNavigate, useParams } from "react-router-dom";

import { getService, updateService } from "@/api/services.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ServiceForm } from "@/components/services/ServiceForm.js";
import { Card, CardContent } from "@/components/ui/card.js";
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
      />
      <Card>
        <CardContent>
          <ServiceForm
            initialValues={{ name: data.name, description: data.description }}
            submitLabel="Save changes"
            onSubmit={async (input) => {
              await updateService(serviceId, input);
              navigate(`/services/${serviceId}`);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
