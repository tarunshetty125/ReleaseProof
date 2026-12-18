import type { CheckResult } from "@releaseproof/contracts";
import { HeartPulse, SlidersHorizontal, Tag } from "lucide-react";

import { StatusBadge } from "@/components/common/StatusBadge.js";
import { Card, CardContent, CardHeader } from "@/components/ui/card.js";
import { cn } from "@/lib/utils.js";

const checkIcons = {
  health: HeartPulse,
  version: Tag,
  configuration: SlidersHorizontal,
} as const;

export function CheckResultCard({ check }: { check: CheckResult }) {
  const Icon = checkIcons[check.type];
  const accentClass =
    check.status === "passed"
      ? "border-t-2 border-t-success"
      : check.status === "failed"
        ? "border-t-2 border-t-destructive"
        : check.status === "error"
          ? "border-t-2 border-t-warning"
          : "border-t-2 border-t-border";

  return (
    <Card className={cn("flex flex-col", accentClass)}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface-subtle text-muted-foreground">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground capitalize">{check.type} check</h3>
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
              {check.code}
            </p>
          </div>
        </div>
        <StatusBadge status={check.status} />
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between space-y-3 pt-4">
        <div className="space-y-2.5">
          <p className="text-sm leading-5 text-foreground">{check.message}</p>
          {check.type === "health" && (
            <div className="rounded-md border border-border bg-surface-subtle/60 px-3 py-2 text-xs text-muted-foreground">
              Expected HTTP {check.http.expectedStatus}; actual HTTP{" "}
              <span className="font-mono text-foreground">
                {check.http.actualStatus ?? "unavailable"}
              </span>
              .
            </div>
          )}
          {check.type === "version" && (
            <div className="rounded-md border border-border bg-surface-subtle/60 px-3 py-2 text-xs text-muted-foreground">
              Expected version{" "}
              <span className="font-mono text-foreground">{check.version.expected}</span>; actual{" "}
              <span className="font-mono text-foreground">
                {check.version.actual ?? "unavailable"}
              </span>
              .
            </div>
          )}
          {check.type === "configuration" && check.configuration.findings.length > 0 && (
            <ul className="space-y-1.5 rounded-md border border-destructive/20 bg-destructive-subtle/60 px-3 py-2 text-xs text-destructive">
              {check.configuration.findings.map((finding) => (
                <li key={finding.key}>
                  <span className="font-mono font-medium">{finding.key}</span>:{" "}
                  {finding.reason.replaceAll("_", " ")}
                </li>
              ))}
            </ul>
          )}
          {check.type === "configuration" && check.configuration.findings.length === 0 && (
            <p className="text-xs text-muted-foreground">
              {check.configuration.requiredKeys.length} required key
              {check.configuration.requiredKeys.length === 1 ? "" : "s"} evaluated without
              persisting values.
            </p>
          )}
        </div>
        <p className="border-t border-border/70 pt-2.5 font-mono text-[11px] text-muted-foreground tabular-nums">
          Duration {check.durationMs} ms
        </p>
      </CardContent>
    </Card>
  );
}
