import type { CheckResult } from "@releaseproof/contracts";

import { StatusBadge } from "@/components/common/StatusBadge.js";
import { Card, CardContent } from "@/components/ui/card.js";

export function CheckResultCard({ check }: { check: CheckResult }) {
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold capitalize">{check.type} check</h3>
            <p className="mt-1 font-mono text-xs text-muted-foreground">{check.code}</p>
          </div>
          <StatusBadge status={check.status} />
        </div>
        <p className="text-sm text-muted-foreground">{check.message}</p>
        {check.type === "health" && (
          <p className="text-xs text-muted-foreground">
            Expected HTTP {check.http.expectedStatus}; actual HTTP{" "}
            {check.http.actualStatus ?? "unavailable"}.
          </p>
        )}
        {check.type === "version" && (
          <p className="text-xs text-muted-foreground">
            Expected version <span className="font-mono">{check.version.expected}</span>; actual{" "}
            <span className="font-mono">{check.version.actual ?? "unavailable"}</span>.
          </p>
        )}
        {check.type === "configuration" && check.configuration.findings.length > 0 && (
          <ul className="space-y-1 text-xs text-muted-foreground">
            {check.configuration.findings.map((finding) => (
              <li key={finding.key}>
                <span className="font-mono">{finding.key}</span>:{" "}
                {finding.reason.replaceAll("_", " ")}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">Duration {check.durationMs} ms</p>
      </CardContent>
    </Card>
  );
}
