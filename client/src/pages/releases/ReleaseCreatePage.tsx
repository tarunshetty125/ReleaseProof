import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { createRelease } from "@/api/releases.api.js";
import { listServices } from "@/api/services.api.js";
import { EmptyState } from "@/components/common/EmptyState.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ReleaseForm } from "@/components/releases/ReleaseForm.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

export function ReleaseCreatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedServiceId = searchParams.get("serviceId") ?? undefined;
  const { data, loading, error, refetch } = useAsyncData(
    (signal) => listServices({ page: 1, limit: 50, sort: "name" }, signal),
    [],
  );

  if (loading) return <TableSkeleton />;
  if (error !== null) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const services = data?.data ?? [];

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Create release"
        description="Define the health, version, and configuration contract for a service release."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/releases">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to releases
            </Link>
          </Button>
        }
      />
      {services.length === 0 ? (
        <EmptyState
          title="Register a service first"
          description="Releases belong to an owned service. Create a service before configuring a release target."
          action={
            <Button asChild>
              <Link to="/services/new">Create service</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent>
            <ReleaseForm
              services={services}
              {...(preselectedServiceId === undefined
                ? {}
                : { initialServiceId: preselectedServiceId })}
              onSubmit={async (input) => {
                const release = await createRelease(input);
                toast.success(`Release ${release.version} created`);
                navigate(`/releases/${release.id}`);
              }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
