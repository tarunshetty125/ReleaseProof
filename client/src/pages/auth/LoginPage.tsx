import { Link, useLocation, useNavigate } from "react-router-dom";

import logoMark from "@/assets/logo-mark.png";
import { AuthForm } from "@/components/auth/AuthForm.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useAuth } from "@/hooks/useAuth.js";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3">
          <img
            src={logoMark}
            alt=""
            className="h-11 w-11 shrink-0 rounded-lg object-cover shadow-sm"
          />
          <div>
            <h1 className="text-xl font-semibold">ReleaseProof</h1>
            <p className="text-sm text-muted-foreground">Evidence before exposure.</p>
          </div>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Welcome back</CardTitle>
            <CardDescription>Log in to review release readiness.</CardDescription>
          </CardHeader>
          <CardContent>
            <AuthForm
              mode="login"
              onSubmit={async ({ email, password }) => {
                await login({ email, password });
                const from = (location.state as { from?: string } | null)?.from ?? "/";
                navigate(from, { replace: true });
              }}
            />
          </CardContent>
        </Card>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          No account?{" "}
          <Link
            to="/register"
            className="text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
