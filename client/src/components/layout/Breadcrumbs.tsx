import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const labels: Record<string, string> = {
  "": "Overview",
  services: "Services",
  releases: "Releases",
  runs: "Verification run",
  new: "Create",
  edit: "Edit",
};

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const segments = pathname.split("/").filter(Boolean);
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
    >
      <Link to="/" className="shrink-0 hover:text-foreground">
        Overview
      </Link>
      {segments.map((segment, index) => {
        const path = `/${segments.slice(0, index + 1).join("/")}`;
        const isId = /^[a-f0-9]{24}$/i.test(segment);
        const label = isId ? segment.slice(0, 8) : (labels[segment] ?? segment);
        return (
          <span key={path} className="flex min-w-0 items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {index === segments.length - 1 ? (
              <span className="truncate text-foreground" aria-current="page">
                {label}
              </span>
            ) : (
              <Link to={path} className="truncate hover:text-foreground">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
