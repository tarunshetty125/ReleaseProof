import type { ServiceDto } from "@releaseproof/contracts";
import { Boxes } from "lucide-react";
import { Link } from "react-router-dom";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.js";

export function ServiceTable({ services }: { services: ServiceDto[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Name</TableHead>
          <TableHead className="hidden md:table-cell">Description</TableHead>
          <TableHead className="hidden sm:table-cell">Created</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {services.map((service) => (
          <TableRow key={service.id}>
            <TableCell className="font-medium">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 hidden h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface-subtle text-muted-foreground sm:inline-flex">
                  <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <Link
                    to={`/services/${service.id}`}
                    className="font-medium text-foreground hover:text-primary-text hover:underline"
                  >
                    {service.name}
                  </Link>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    {service.id.slice(0, 8)}…
                  </p>
                  {service.description !== undefined && (
                    <p className="mt-1 text-xs text-muted-foreground md:hidden">
                      {service.description}
                    </p>
                  )}
                </div>
              </div>
            </TableCell>
            <TableCell className="hidden max-w-md truncate text-muted-foreground md:table-cell">
              {service.description ?? "—"}
            </TableCell>
            <TableCell className="hidden text-xs text-muted-foreground tabular-nums sm:table-cell">
              {new Date(service.createdAt).toLocaleDateString()}
            </TableCell>
            <TableCell className="text-right">
              <div className="inline-flex items-center gap-3 text-xs">
                <Link
                  to={`/services/${service.id}`}
                  className="text-muted-foreground hover:text-foreground hover:underline"
                >
                  View
                </Link>
                <Link
                  to={`/services/${service.id}/edit`}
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
