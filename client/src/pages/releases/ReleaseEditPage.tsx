import { useNavigate, useParams } from "react-router-dom";

import { getRelease, updateRelease } from "@/api/releases.api.js";
import { listServices } from "@/api/services.api.js";
import { ErrorState } from "@/components/common/ErrorState.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ReleaseForm } from "@/components/releases/ReleaseForm.js";
import { Card, CardContent } from "@/components/ui/card.js";
import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

export function ReleaseEditPage() {
  const { releaseId = "" } = useParams();
  const navigate = useNavigate();
  const release = useAsyncData((signal) => getRelease(releaseId, signal), [releaseId]);
  const services = useAsyncData(
    (signal) => listServices({ page: 1, limit: 50, sort: "name" }, signal),
    [],
  );
  if (release.loading || services.loading) return <TableSkeleton />;
  if (release.error !== null)
    return <ErrorState error={release.error} onRetry={() => void release.refetch()} />;
  if (services.error !== null)
    return <ErrorState error={services.error} onRetry={() => void services.refetch()} />;
  if (release.data === null) return null;
  return (
    <div className="max-w-4xl">
      <PageHeader
        title={`Edit ${release.data.version}`}
        description="Changes apply to future verification runs; historical snapshots remain unchanged."
      />
      <Card>
        <CardContent>
          <ReleaseForm
            services={services.data?.data ?? []}
            initialRelease={release.data}
            onSubmitUpdate={async (input) => {
              await updateRelease(releaseId, input);
              navigate(`/releases/${releaseId}`);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
