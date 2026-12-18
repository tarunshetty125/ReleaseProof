import { ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { AuthForm } from "@/components/auth/AuthForm.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useAuth } from "@/hooks/useAuth.js";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-foreground text-surface">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">ReleaseProof</h1>
            <p className="text-sm text-muted-foreground">Evidence before exposure.</p>
          </div>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Create your account</CardTitle>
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
            className="text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
