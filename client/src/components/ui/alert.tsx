import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils.js";

const alertVariants = cva("relative flex gap-3 rounded-lg border px-4 py-3 text-sm", {
  variants: {
    variant: {
      default: "border-border bg-surface text-foreground",
      info: "border-primary/25 bg-primary-subtle text-primary-text",
      success: "border-success/25 bg-success-subtle text-success",
      warning: "border-warning/25 bg-warning-subtle text-warning",
      destructive: "border-destructive/25 bg-destructive-subtle text-destructive",
    },
  },
  defaultVariants: { variant: "default" },
});

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps) {
  return <div role="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

export function AlertTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("font-semibold leading-5", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <div className={cn("mt-1 text-xs leading-5", className)} {...props} />;
}
