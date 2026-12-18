import { createServiceRequestSchema, type CreateServiceRequest } from "@releaseproof/contracts";
import { useState, type FormEvent } from "react";

import { ApiClientError } from "@/api/axios.js";
import { Button } from "@/components/ui/button.js";
import { FormField } from "@/components/common/FormField.js";
import { Input } from "@/components/ui/input.js";
import { Textarea } from "@/components/ui/textarea.js";

interface ServiceFormProps {
  initialValues?: Partial<CreateServiceRequest>;
  submitLabel: string;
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
    } catch (error) {
      setError(error instanceof ApiClientError ? error.message : "Unable to save the service.");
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
          required
          maxLength={80}
        />
      </FormField>
      <FormField id="service-description" label="Description" hint="Optional, up to 300 characters">
        <Textarea
          id="service-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={300}
        />
      </FormField>
      {error !== null && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
