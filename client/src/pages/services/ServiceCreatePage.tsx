import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { createService } from "@/api/services.api.js";
import { PageHeader } from "@/components/common/PageHeader.js";
import { ServiceForm } from "@/components/services/ServiceForm.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";

export function ServiceCreatePage() {
  const navigate = useNavigate();
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Create service"
        description="Define a service that will own release verification contracts."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/services">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to services
            </Link>
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Service identity</CardTitle>
          <CardDescription>
            Services group release targets and ownership boundaries.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ServiceForm
            submitLabel="Create service"
            onSubmit={async (input) => {
              const service = await createService(input);
              toast.success(`Service "${service.name}" created`);
              navigate(`/services/${service.id}`);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
