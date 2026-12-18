import { createRunRequestSchema } from "@releaseproof/contracts";
import { AlertCircle, Loader2, Play, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog.js";
import { Textarea } from "@/components/ui/textarea.js";
import { useRunExecution } from "@/hooks/useRunExecution.js";

const safeExample = JSON.stringify(
  { APP_MODE: "staging", REGION: "ap-south-1", MAX_CONNECTIONS: 25 },
  null,
  2,
);

export function RunConfigurationDialog({
  releaseId,
  requiredConfigKeys = [],
}: {
  releaseId: string;
  requiredConfigKeys?: string[];
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [configuration, setConfiguration] = useState(safeExample);
  const [inputError, setInputError] = useState<string | null>(null);
  const { run, loading, error, start, retry } = useRunExecution(releaseId);

  const submit = async (retryRequest: boolean) => {
    setInputError(null);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(configuration);
    } catch {
      setInputError("Configuration must be valid JSON.");
      return;
    }
    const parsed = createRunRequestSchema.safeParse({ configuration: parsedJson });
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? "Configuration is invalid.");
      return;
    }
    const result = retryRequest
      ? await retry(parsed.data.configuration)
      : await start(parsed.data.configuration);
    if (result !== undefined && result !== null && result.status === "completed") {
      setOpen(false);
      toast.success("Verification completed");
      navigate(`/runs/${result.id}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          Run checks
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Run readiness verification"
        description="Provide non-secret configuration for this execution only. Values are never stored by ReleaseProof."
      >
        <div className="space-y-4">
          {requiredConfigKeys.length > 0 && (
            <div className="rounded-md border border-border bg-surface-subtle/70 p-3">
              <p className="text-xs font-medium text-foreground">Expected keys</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {requiredConfigKeys.map((key) => (
                  <Badge key={key} variant="default" className="font-mono text-[11px]">
                    {key}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <label htmlFor="run-configuration" className="text-sm font-medium text-foreground">
              Configuration JSON
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setInputError(null);
                setConfiguration(safeExample);
              }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Load safe example
            </Button>
          </div>
          <Textarea
            id="run-configuration"
            className="min-h-48 font-mono text-xs"
            value={configuration}
            onChange={(event) => setConfiguration(event.target.value)}
            spellCheck={false}
          />
          {inputError !== null && (
            <Alert variant="destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <AlertDescription className="mt-0 text-sm">{inputError}</AlertDescription>
            </Alert>
          )}
          {error !== null && (
            <Alert variant="destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <AlertDescription className="mt-0 space-y-2 text-sm">
                <p>{error.message}</p>
                {error.code === "NETWORK_ERROR" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void submit(true)}
                  >
                    Retry with same idempotency key
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}
          {run !== null && error === null && (
            <p className="text-sm text-muted-foreground">
              Latest result:{" "}
              <Link
                to={`/runs/${run.id}`}
                className="font-medium text-primary-text underline underline-offset-4 hover:opacity-80"
              >
                View verification evidence
              </Link>
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <DialogClose asChild>
              <Button variant="outline" disabled={loading}>
                Cancel
              </Button>
            </DialogClose>
            <Button disabled={loading} onClick={() => void submit(false)}>
              {loading && (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              {loading ? "Running checks…" : "Run checks"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
