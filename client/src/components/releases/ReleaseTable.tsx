import type { ReleaseDto } from "@releaseproof/contracts";
import { Link } from "react-router-dom";

import { StatusBadge } from "@/components/common/StatusBadge.js";

export function ReleaseTable({ releases }: { releases: ReleaseDto[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-surface-subtle text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Version</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Service</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Environment</th>
            <th className="px-4 py-3 font-medium">Readiness</th>
            <th className="hidden px-4 py-3 font-medium lg:table-cell">Latest run</th>
            <th className="px-4 py-3 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {releases.map((release) => (
            <tr
              key={release.id}
              className="border-t border-border transition-colors hover:bg-surface-subtle"
            >
              <td className="px-4 py-3 font-mono text-xs font-medium">
                <Link
                  to={`/releases/${release.id}`}
                  className="text-foreground hover:text-primary hover:underline"
                >
                  {release.version}
                </Link>
                <p className="mt-1 font-sans text-xs text-muted-foreground md:hidden">
                  {release.service.name}
                </p>
              </td>
              <td className="hidden px-4 py-3 md:table-cell">{release.service.name}</td>
              <td className="hidden px-4 py-3 capitalize sm:table-cell">{release.environment}</td>
              <td className="px-4 py-3">
                <StatusBadge status={release.verificationStatus} />
              </td>
              <td className="hidden px-4 py-3 text-xs text-muted-foreground lg:table-cell">
                {release.latestRun === null
                  ? "No runs"
                  : new Date(release.latestRun.startedAt).toLocaleString()}
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  to={`/releases/${release.id}/edit`}
                  className="text-xs text-primary hover:underline"
                >
                  Edit
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
