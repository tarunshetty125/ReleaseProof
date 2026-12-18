import { AlertCircle } from "lucide-react";

import { ApiClientError } from "@/api/axios.js";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert.js";
import { Button } from "@/components/ui/button.js";

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message =
    error instanceof ApiClientError ? error.message : "Something went wrong. Please try again.";
  const requestId = error instanceof ApiClientError ? error.requestId : undefined;
  return (
    <Alert variant="destructive" className="p-5">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <AlertTitle className="text-sm">Unable to load this content</AlertTitle>
        <AlertDescription className="text-sm">
          <p>{message}</p>
          {requestId !== undefined && (
            <p className="mt-2 font-mono text-xs opacity-90">Request ID: {requestId}</p>
          )}
          {onRetry !== undefined && (
            <Button className="mt-4" variant="outline" size="sm" onClick={onRetry}>
              Try again
            </Button>
          )}
        </AlertDescription>
      </div>
    </Alert>
  );
}
