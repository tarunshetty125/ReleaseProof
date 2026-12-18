import { Navigate, Outlet, useLocation } from "react-router-dom";

import { TableSkeleton } from "@/components/ui/skeleton.js";
import { useAuth } from "@/hooks/useAuth.js";

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <div className="p-8">
        <TableSkeleton />
      </div>
    );
  if (user === null) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function safeRedirectPath(state: unknown): string {
  if (typeof state !== "object" || state === null || !("from" in state)) return "/";
  const from = state.from;
  if (typeof from !== "string" || !from.startsWith("/") || from.startsWith("//")) return "/";
  return from;
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <div className="p-8">
        <TableSkeleton />
      </div>
    );
  if (user !== null) return <Navigate to={safeRedirectPath(location.state)} replace />;
  return <Outlet />;
}
