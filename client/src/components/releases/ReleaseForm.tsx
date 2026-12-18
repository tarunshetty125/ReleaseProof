import type {
  CreateReleaseRequest,
  Environment,
  ReleaseDto,
  ServiceDto,
  UpdateReleaseRequest,
} from "@releaseproof/contracts";
import { createReleaseRequestSchema, updateReleaseRequestSchema } from "@releaseproof/contracts";
import { AlertCircle } from "lucide-react";
import { useState, type FormEvent } from "react";

import { ApiClientError } from "@/api/axios.js";
import { FormField } from "@/components/common/FormField.js";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Select } from "@/components/ui/select.js";
import { Separator } from "@/components/ui/separator.js";
import { Textarea } from "@/components/ui/textarea.js";
import { demoPresets } from "@/config/demoPresets.js";

interface ReleaseFormProps {
  services: ServiceDto[];
  initialServiceId?: string;
  initialRelease?: ReleaseDto;
  onSubmit?: (input: CreateReleaseRequest) => Promise<void>;
  onSubmitUpdate?: (input: UpdateReleaseRequest) => Promise<void>;
}

export function ReleaseForm({
  services,
  initialServiceId,
  initialRelease,
  onSubmit,
  onSubmitUpdate,
}: ReleaseFormProps) {
  const defaultServiceId =
    initialRelease?.service.id ??
    (initialServiceId !== undefined && services.some((s) => s.id === initialServiceId)
      ? initialServiceId
      : (services[0]?.id ?? ""));

  const [serviceId, setServiceId] = useState(defaultServiceId);
  const [version, setVersion] = useState(initialRelease?.version ?? "1.4.0");
  const [environment, setEnvironment] = useState<Environment>(
    initialRelease?.environment ?? "staging",
  );
  const [baseUrl, setBaseUrl] = useState(
    initialRelease?.target.baseUrl ?? demoPresets[0]!.target.baseUrl,
  );
  const [healthPath, setHealthPath] = useState(initialRelease?.target.healthPath ?? "/health");
  const [expectedHealthStatus, setExpectedHealthStatus] = useState(
    initialRelease?.target.expectedHealthStatus ?? 200,
  );
  const [versionPath, setVersionPath] = useState(initialRelease?.target.versionPath ?? "/version");
  const [versionField, setVersionField] = useState(
    initialRelease?.target.versionField ?? "version",
  );
  const [requiredKeys, setRequiredKeys] = useState(
    initialRelease?.requiredConfigKeys.join("\n") ?? demoPresets[0]!.requiredConfigKeys.join("\n"),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parsedKeys = requiredKeys
    .split(/[\n,]+/)
    .map((key) => key.trim())
    .filter(Boolean);

  const applyPreset = (presetId: string) => {
    const preset = demoPresets.find((candidate) => candidate.id === presetId);
    if (preset === undefined) return;
    setVersion(preset.version);
    setBaseUrl(preset.target.baseUrl);
    setHealthPath(preset.target.healthPath);
    setExpectedHealthStatus(preset.target.expectedHealthStatus);
    setVersionPath(preset.target.versionPath);
    setVersionField(preset.target.versionField);
    setRequiredKeys(preset.requiredConfigKeys.join("\n"));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const baseInput = {
      version,
      environment,
      target: { baseUrl, healthPath, expectedHealthStatus, versionPath, versionField },
      requiredConfigKeys: parsedKeys,
    };
    setSubmitting(true);
    try {
      if (initialRelease === undefined) {
        const parsed = createReleaseRequestSchema.safeParse({ serviceId, ...baseInput });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Review the release configuration.");
          return;
        }
        if (onSubmit === undefined) throw new Error("Create handler is required.");
        await onSubmit(parsed.data);
      } else {
        if (onSubmitUpdate === undefined) throw new Error("Update handler is required.");
        const parsed = updateReleaseRequestSchema.safeParse(baseInput);
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Review the release configuration.");
          return;
        }
        await onSubmitUpdate(parsed.data);
      }
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : "Unable to save the release.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6" noValidate>
      {initialRelease === undefined && (
        <section className="rounded-lg border border-border bg-surface-subtle/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Demo presets</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Presets only configure local target contracts; they do not fabricate verification
                results.
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {demoPresets.map((preset) => (
              <Button
                key={preset.id}
                type="button"
                variant={baseUrl === preset.target.baseUrl ? "secondary" : "outline"}
                size="sm"
                onClick={() => applyPreset(preset.id)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Release metadata</h2>
          <p className="text-xs text-muted-foreground">
            Bind a semantic version and deployment environment to an owned service.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="service" label="Service">
            <Select
              id="service"
              value={serviceId}
              onChange={(event) => setServiceId(event.target.value)}
              disabled={initialRelease !== undefined}
            >
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField id="environment" label="Environment">
            <Select
              id="environment"
              value={environment}
              onChange={(event) => setEnvironment(event.target.value as Environment)}
            >
              <option value="development">Development</option>
              <option value="staging">Staging</option>
              <option value="production">Production</option>
            </Select>
          </FormField>
          <FormField id="version" label="Expected version">
            <Input
              id="version"
              value={version}
              onChange={(event) => setVersion(event.target.value)}
              required
              className="font-mono"
            />
          </FormField>
          <FormField id="expected-status" label="Expected health status">
            <Input
              id="expected-status"
              type="number"
              min={200}
              max={399}
              value={expectedHealthStatus}
              onChange={(event) => setExpectedHealthStatus(Number(event.target.value))}
              required
            />
          </FormField>
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Endpoint configuration</h2>
          <p className="text-xs text-muted-foreground">
            Endpoints are validated by backend SSRF guards and probed with pinned DNS resolution.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="base-url"
            label="Target base URL"
            hint="Must match the server-side target allowlist"
          >
            <Input
              id="base-url"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
              required
              className="font-mono text-xs"
            />
          </FormField>
          <FormField id="health-path" label="Health path">
            <Input
              id="health-path"
              value={healthPath}
              onChange={(event) => setHealthPath(event.target.value)}
              required
              className="font-mono"
            />
          </FormField>
          <FormField id="version-path" label="Version path">
            <Input
              id="version-path"
              value={versionPath}
              onChange={(event) => setVersionPath(event.target.value)}
              required
              className="font-mono"
            />
          </FormField>
          <FormField id="version-field" label="Version response field">
            <Input
              id="version-field"
              value={versionField}
              onChange={(event) => setVersionField(event.target.value)}
              required
              className="font-mono"
            />
          </FormField>
        </div>
      </section>

      <Separator />

      <section className="space-y-3">
        <FormField
          id="required-keys"
          label="Required configuration keys"
          hint="One key per line. Keys are validated by the backend; values are entered only at run time."
        >
          <Textarea
            id="required-keys"
            value={requiredKeys}
            onChange={(event) => setRequiredKeys(event.target.value)}
            required
          />
        </FormField>
        {parsedKeys.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">
              {parsedKeys.length} key{parsedKeys.length === 1 ? "" : "s"}:
            </span>
            {parsedKeys.map((key) => (
              <Badge key={key} variant="default" className="font-mono text-[11px]">
                {key}
              </Badge>
            ))}
          </div>
        )}
      </section>

      {error !== null && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <AlertDescription className="mt-0 text-sm">{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex justify-end pt-1">
        <Button type="submit" disabled={submitting || services.length === 0}>
          {submitting
            ? "Saving…"
            : initialRelease === undefined
              ? "Create release"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
