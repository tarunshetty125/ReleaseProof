import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils.js";

export function Avatar({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-subtle text-xs font-semibold text-primary-text",
        className,
      )}
      {...props}
    />
  );
}

export function AvatarFallback({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("uppercase leading-none", className)} {...props} />;
}
