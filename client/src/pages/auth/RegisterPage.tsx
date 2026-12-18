import { CheckCircle2, LockKeyhole, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { AuthForm } from "@/components/auth/AuthForm.js";
import { BrandMark } from "@/components/common/BrandMark.js";
import { ThemeToggle } from "@/components/common/ThemeToggle.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useAuth } from "@/hooks/useAuth.js";

const guarantees = [
  {
    icon: ShieldCheck,
    title: "Explicit target contracts",
    detail: "Bind services, semantic versions, and allowed HTTPS paths cleanly.",
  },
  {
    icon: CheckCircle2,
    title: "Atomic run locking",
    detail: "Idempotent verification submissions with 30-second execution lease recovery.",
  },
  {
    icon: LockKeyhole,
    title: "Strict secret hygiene",
    detail: "Configuration values and response payloads are never persisted in verification runs.",
  },
] as const;

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandMark size="md" heading showTagline />
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.05fr_420px]">
          <div className="hidden space-y-6 lg:block">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              Evidence before exposure
            </div>
            <div className="space-y-3">
              <p className="text-3xl font-semibold tracking-tight text-foreground">
                Establish deterministic release gates across every environment.
              </p>
              <p className="max-w-lg text-sm leading-6 text-muted-foreground">
                Create an account to register your services, define target readiness contracts, and
                inspect verification evidence per release.
              </p>
            </div>
            <div className="space-y-3 pt-2">
              {guarantees.map(({ icon: Icon, title, detail }) => (
                <div
                  key={title}
                  className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3.5"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-subtle text-primary-text">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mx-auto w-full max-w-md lg:mx-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Create your account</CardTitle>
                <CardDescription>Start verifying releases with explicit evidence.</CardDescription>
              </CardHeader>
              <CardContent>
                <AuthForm
                  mode="register"
                  onSubmit={async ({ name, email, password }) => {
                    await register({ name: name ?? "", email, password });
                    navigate("/", { replace: true });
                  }}
                />
              </CardContent>
            </Card>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              Already registered?{" "}
              <Link
                to="/login"
                className="font-medium text-primary-text underline underline-offset-4 hover:opacity-80"
              >
                Log in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
