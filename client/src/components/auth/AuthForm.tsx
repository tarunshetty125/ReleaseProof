import { loginRequestSchema, registerRequestSchema } from "@releaseproof/contracts";
import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";

import { ApiClientError } from "@/api/axios.js";
import { Button } from "@/components/ui/button.js";
import { FormField } from "@/components/common/FormField.js";
import { Input } from "@/components/ui/input.js";

interface AuthFormProps {
  mode: "login" | "register";
  onSubmit: (values: { name?: string; email: string; password: string }) => Promise<void>;
}

export function AuthForm({ mode, onSubmit }: AuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const candidate = { ...(mode === "register" ? { name } : {}), email, password };
    const parsed = (mode === "register" ? registerRequestSchema : loginRequestSchema).safeParse(
      candidate,
    );
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your details and try again.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ ...(mode === "register" ? { name } : {}), email, password });
    } catch (error) {
      setError(
        error instanceof ApiClientError ? error.message : "Unable to continue. Please try again.",
      );
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
      {mode === "register" && (
        <FormField id="name" label="Name">
          <Input
            id="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            required
            maxLength={80}
          />
        </FormField>
      )}
      <FormField id="email" label="Email">
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </FormField>
      <FormField id="password" label="Password" hint="12–72 UTF-8 bytes">
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            className="pr-11"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-0.5"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
      </FormField>
      {error !== null && (
        <p
          role="alert"
          className="rounded-md bg-destructive-subtle px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
      </Button>
    </form>
  );
}
