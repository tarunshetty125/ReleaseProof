import type {
  CheckStatus,
  RunStatus,
  RunVerdict,
  VerificationStatus,
} from "@releaseproof/contracts";
import { AlertTriangle, CheckCircle2, Clock3, Loader2, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge.js";
import { cn } from "@/lib/utils.js";

interface StatusBadgeProps {
  status: VerificationStatus | RunStatus | RunVerdict | CheckStatus | null;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  if (status === "passed") {
    return (
      <Badge variant="success" className={cn("tabular-nums", className)}>
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Passed
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge variant="destructive" className={cn("tabular-nums", className)}>
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Failed
      </Badge>
    );
  }
  if (status === "error") {
    return (
      <Badge variant="warning" className={cn("tabular-nums", className)}>
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Error
      </Badge>
    );
  }
  if (status === "pending") {
    return (
      <Badge className={cn("tabular-nums", className)}>
        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
        Pending
      </Badge>
    );
  }
  if (status === "running") {
    return (
      <Badge variant="primary" className={cn("tabular-nums", className)}>
        <Loader2
          className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        Running
      </Badge>
    );
  }
  return (
    <Badge className={cn("tabular-nums", className)}>
      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
      Unverified
    </Badge>
  );
}
