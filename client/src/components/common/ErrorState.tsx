import { AlertCircle } from "lucide-react";

import { ApiClientError } from "@/api/axios.js";
import { Button } from "@/components/ui/button.js";

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message =
    error instanceof ApiClientError ? error.message : "Something went wrong. Please try again.";
  const requestId = error instanceof ApiClientError ? error.requestId : undefined;
  return (
    <div
      role="alert"
      className="rounded-xl border border-destructive/20 bg-destructive-subtle p-5 text-destructive"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-semibold">Unable to load this content</h2>
          <p className="mt-1 text-sm">{message}</p>
          {requestId !== undefined && (
            <p className="mt-2 font-mono text-xs">Request ID: {requestId}</p>
          )}
          {onRetry !== undefined && (
            <Button className="mt-4" variant="outline" size="sm" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
