import { createServiceRequestSchema, type CreateServiceRequest } from "@releaseproof/contracts";
import { AlertCircle } from "lucide-react";
import { useState, type FormEvent } from "react";

import { ApiClientError } from "@/api/axios.js";
import { FormField } from "@/components/common/FormField.js";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Textarea } from "@/components/ui/textarea.js";

interface ServiceFormProps {
  initialValues?: Partial<CreateServiceRequest>;
  submitLabel: string;
  cancelTo?: string;
  onSubmit: (input: CreateServiceRequest) => Promise<void>;
}

export function ServiceForm({ initialValues = {}, submitLabel, onSubmit }: ServiceFormProps) {
  const [name, setName] = useState(initialValues.name ?? "");
  const [description, setDescription] = useState(initialValues.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const input = { name, ...(description.trim().length > 0 ? { description } : {}) };
    const parsed = createServiceRequestSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Review the service details.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(parsed.data);
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : "Unable to save the service.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5" noValidate>
      <FormField id="service-name" label="Service name" hint="1–80 characters">
        <Input
          id="service-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="checkout-api"
          required
          maxLength={80}
        />
      </FormField>
      <FormField
        id="service-description"
        label="Description"
        hint={`Optional, up to 300 characters (${description.length}/300)`}
      >
        <Textarea
          id="service-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Core payment and order orchestration backend."
          maxLength={300}
        />
      </FormField>
      {error !== null && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <AlertDescription className="mt-0 text-sm">{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex items-center justify-end gap-2 pt-1">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
