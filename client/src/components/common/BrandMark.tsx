import logoMark from "@/assets/logo-mark.png";
import { cn } from "@/lib/utils.js";

const sizeClasses = {
  sm: "h-7 w-7 rounded-md",
  md: "h-8 w-8 rounded-md",
  lg: "h-10 w-10 rounded-lg",
} as const;

export function BrandMark({
  size = "md",
  collapsed = false,
  showTagline = false,
  heading = false,
  className,
}: {
  size?: keyof typeof sizeClasses;
  collapsed?: boolean;
  showTagline?: boolean;
  heading?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", collapsed && "justify-center", className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden border border-border/80 bg-[#0b1220] shadow-xs ring-1 ring-black/5 dark:ring-white/10",
          sizeClasses[size],
        )}
      >
        <img
          src={logoMark}
          alt={collapsed ? "ReleaseProof" : ""}
          className="h-full w-full object-cover"
        />
      </span>
      {!collapsed && (
        <div className="min-w-0">
          {heading ? (
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
              ReleaseProof
            </h1>
          ) : (
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              ReleaseProof
            </p>
          )}
          {showTagline && (
            <p className="truncate text-xs text-muted-foreground">Evidence before exposure.</p>
          )}
        </div>
      )}
    </div>
  );
}
