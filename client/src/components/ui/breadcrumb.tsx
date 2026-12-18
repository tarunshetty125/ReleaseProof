import { ChevronRight } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";

import { cn } from "@/lib/utils.js";

export function Breadcrumb({ children, className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)} {...props}>
      {children}
    </nav>
  );
}

export function BreadcrumbList({ className, ...props }: HTMLAttributes<HTMLOListElement>) {
  return (
    <ol
      className={cn("flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

export function BreadcrumbItem({ className, ...props }: HTMLAttributes<HTMLLIElement>) {
  return <li className={cn("inline-flex min-w-0 items-center gap-1.5", className)} {...props} />;
}

export function BreadcrumbLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cn("truncate transition-colors hover:text-foreground", className)}
      {...props}
    />
  );
}

export function BreadcrumbPage({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      aria-current="page"
      className={cn("truncate font-medium text-foreground", className)}
      {...props}
    />
  );
}

export function BreadcrumbSeparator({ children }: { children?: ReactNode }) {
  return (
    <li role="presentation" aria-hidden="true" className="shrink-0 text-muted-foreground/70">
      {children ?? <ChevronRight className="h-3.5 w-3.5" />}
    </li>
  );
}
