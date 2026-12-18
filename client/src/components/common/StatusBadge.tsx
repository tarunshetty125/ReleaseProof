import type {
  CheckStatus,
  RunStatus,
  RunVerdict,
  VerificationStatus,
} from "@releaseproof/contracts";
import { AlertTriangle, CheckCircle2, Clock3, Loader2, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge.js";

interface StatusBadgeProps {
  status: VerificationStatus | RunStatus | RunVerdict | CheckStatus | null;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === "passed") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Passed
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge variant="destructive">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Failed
      </Badge>
    );
  }
  if (status === "error") {
    return (
      <Badge variant="warning">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Error
      </Badge>
    );
  }
  if (status === "pending") {
    return (
      <Badge>
        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
        Pending
      </Badge>
    );
  }
  if (status === "running") {
    return (
      <Badge variant="primary">
        <Loader2
          className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        Running
      </Badge>
    );
  }
  return (
    <Badge>
      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
      Unverified
    </Badge>
  );
}
