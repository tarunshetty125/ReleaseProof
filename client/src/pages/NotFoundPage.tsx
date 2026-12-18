import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button.js";

export function NotFoundPage() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <p className="text-sm font-medium text-primary">404</p>
        <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">The page you requested does not exist.</p>
        <Button asChild className="mt-5">
          <Link to="/">Back to overview</Link>
        </Button>
      </div>
    </div>
  );
}
