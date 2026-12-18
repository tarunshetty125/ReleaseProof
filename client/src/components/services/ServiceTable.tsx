import type { ServiceDto } from "@releaseproof/contracts";
import { Link } from "react-router-dom";

export function ServiceTable({ services }: { services: ServiceDto[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-surface-subtle text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Description</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Created</th>
            <th className="px-4 py-3 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {services.map((service) => (
            <tr
              key={service.id}
              className="border-t border-border transition-colors hover:bg-surface-subtle"
            >
              <td className="px-4 py-3 font-medium">
                <Link
                  to={`/services/${service.id}`}
                  className="text-foreground hover:text-primary hover:underline"
                >
                  {service.name}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground md:hidden">
                  {service.description}
                </p>
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                {service.description ?? "—"}
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">
                {new Date(service.createdAt).toLocaleDateString()}
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  to={`/services/${service.id}/edit`}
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
