import { useNavigate } from "react-router-dom";

import { createService } from "@/api/services.api.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ServiceForm } from "@/components/services/ServiceForm.js";
import { Card, CardContent } from "@/components/ui/card.js";

export function ServiceCreatePage() {
  const navigate = useNavigate();
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Create service"
        description="Define a service that will own release verification contracts."
      />
      <Card>
        <CardContent>
          <ServiceForm
            submitLabel="Create service"
            onSubmit={async (input) => {
              const service = await createService(input);
              navigate(`/services/${service.id}`);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
