import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent } from "@/components/ui/card.js";

export function NotFoundPage() {
  return (
    <div className="grid min-h-[65vh] place-items-center px-4">
      <Card className="w-full max-w-md text-center">
        <CardContent className="space-y-4 py-10">
          <Badge variant="primary" className="font-mono">
            404
          </Badge>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Page not found</h1>
            <p className="text-sm text-muted-foreground">
              The route you requested does not exist in this workspace.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Button asChild>
              <Link to="/">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to overview
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/releases">View releases</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
