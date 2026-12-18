import { useNavigate } from "react-router-dom";

import { createRelease } from "@/api/releases.api.js";
import { listServices } from "@/api/services.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ReleaseForm } from "@/components/releases/ReleaseForm.js";
import { Card, CardContent } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

export function ReleaseCreatePage() {
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useAsyncData(
    (signal) => listServices({ page: 1, limit: 50, sort: "name" }, signal),
    [],
  );
  if (loading) return <TableSkeleton />;
  if (error !== null) return <ErrorState error={error} onRetry={() => void refetch()} />;
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Create release"
        description="Define the health, version, and configuration contract for a service release."
      />
      <Card>
        <CardContent>
          <ReleaseForm
            services={data?.data ?? []}
            onSubmit={async (input) => {
              const release = await createRelease(input);
              navigate(`/releases/${release.id}`);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
