import type { ReleaseDto } from "@releaseproof/contracts";
import { ArrowUpRight, Globe } from "lucide-react";
import { Link } from "react-router-dom";

import { StatusBadge } from "@/components/common/StatusBadge.js";
import { Badge } from "@/components/ui/badge.js";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.js";

function formatTargetHost(rawUrl: string): string {
  try {
    return new URL(rawUrl).host;
  } catch {
    return rawUrl;
  }
}

export function ReleaseTable({ releases }: { releases: ReleaseDto[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Version</TableHead>
          <TableHead className="hidden md:table-cell">Service</TableHead>
          <TableHead className="hidden sm:table-cell">Environment</TableHead>
          <TableHead className="hidden xl:table-cell">Target</TableHead>
          <TableHead>Readiness</TableHead>
          <TableHead className="hidden lg:table-cell">Latest run</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {releases.map((release) => (
          <TableRow key={release.id}>
            <TableCell className="font-mono text-xs font-medium">
              <Link
                to={`/releases/${release.id}`}
                className="text-foreground hover:text-primary-text hover:underline"
              >
                {release.version}
              </Link>
              <p className="mt-1 font-sans text-xs text-muted-foreground md:hidden">
                {release.service.name} · <span className="capitalize">{release.environment}</span>
              </p>
            </TableCell>
            <TableCell className="hidden font-medium text-foreground md:table-cell">
              <Link
                to={`/services/${release.service.id}`}
                className="hover:text-primary-text hover:underline"
              >
                {release.service.name}
              </Link>
            </TableCell>
            <TableCell className="hidden sm:table-cell">
              <Badge variant="default" className="capitalize">
                {release.environment}
              </Badge>
            </TableCell>
            <TableCell className="hidden max-w-52 truncate font-mono text-xs text-muted-foreground xl:table-cell">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{formatTargetHost(release.target.baseUrl)}</span>
              </span>
            </TableCell>
            <TableCell>
              <StatusBadge status={release.verificationStatus} />
            </TableCell>
            <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
              {release.latestRun === null ? (
                "No runs"
              ) : (
                <Link
                  to={`/runs/${release.latestRun.id}`}
                  className="inline-flex items-center gap-1 text-foreground hover:text-primary-text hover:underline"
                >
                  {new Date(release.latestRun.startedAt).toLocaleString()}
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              )}
            </TableCell>
            <TableCell className="text-right">
              <div className="inline-flex items-center gap-3 text-xs">
                <Link
                  to={`/releases/${release.id}`}
                  className="text-muted-foreground hover:text-foreground hover:underline"
                >
                  Inspect
                </Link>
                <Link
                  to={`/releases/${release.id}/edit`}
                  className="font-medium text-primary-text hover:underline"
                >
                  Edit
                </Link>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
