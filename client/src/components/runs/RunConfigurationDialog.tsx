import { createRunRequestSchema } from "@releaseproof/contracts";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useRunExecution } from "@/hooks/useRunExecution.js";
import { Button } from "@/components/ui/button.js";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog.js";
import { Textarea } from "@/components/ui/textarea.js";

const safeExample = JSON.stringify(
  { APP_MODE: "staging", REGION: "ap-south-1", MAX_CONNECTIONS: 25 },
  null,
  2,
);

export function RunConfigurationDialog({ releaseId }: { releaseId: string }) {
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
        <Button>Run checks</Button>
      </DialogTrigger>
      <DialogContent
        title="Run readiness verification"
        description="Provide non-secret configuration for this execution only. Values are never stored by ReleaseProof."
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="run-configuration" className="text-sm font-medium">
              Configuration JSON
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfiguration(safeExample)}
            >
              Load safe example
            </Button>
          </div>
          <Textarea
            id="run-configuration"
            className="min-h-52"
            value={configuration}
            onChange={(event) => setConfiguration(event.target.value)}
            spellCheck={false}
          />
          {inputError !== null && (
            <p role="alert" className="text-sm text-destructive">
              {inputError}
            </p>
          )}
          {error !== null && (
            <div
              role="alert"
              className="rounded-md bg-destructive-subtle p-3 text-sm text-destructive"
            >
              <p>{error.message}</p>
              {error.code === "NETWORK_ERROR" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => void submit(true)}
                >
                  Retry with same idempotency key
                </Button>
              )}
            </div>
          )}
          {run !== null && error === null && (
            <p className="text-sm text-muted-foreground">
              Latest result:{" "}
              <Link
                to={`/runs/${run.id}`}
                className="text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                View verification evidence
              </Link>
            </p>
          )}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" disabled={loading}>
                Cancel
              </Button>
            </DialogClose>
            <Button disabled={loading} onClick={() => void submit(false)}>
              {loading ? "Running checks…" : "Run checks"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
