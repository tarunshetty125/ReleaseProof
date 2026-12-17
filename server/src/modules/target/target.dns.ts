import { lookup } from "node:dns/promises";

import { isDemoIp, isPublicIp, parseIpLiteral } from "./target.ip.js";
import { TargetError } from "./target.errors.js";
import type { TargetBase, TargetResolver } from "./target.types.js";

export interface ResolvedTarget extends TargetBase {
  address: string;
  family: 4 | 6;
}

export const systemTargetResolver: TargetResolver = {
  async resolve(hostname) {
    const records = await lookup(hostname, { all: true, verbatim: true });
    return records
      .map((record) => record.address)
      .sort((left, right) => {
        const leftFamily = left.includes(":") ? 6 : 4;
        const rightFamily = right.includes(":") ? 6 : 4;
        return leftFamily - rightFamily;
      });
  },
};

export async function resolveTargetAddress(
  target: TargetBase,
  resolver: TargetResolver = systemTargetResolver,
): Promise<ResolvedTarget> {
  const literal = parseIpLiteral(target.hostname);
  if (literal !== null) {
    const allowed = target.kind === "public" ? isPublicIp(literal) : isDemoIp(literal);
    if (!allowed) throw new TargetError("TARGET_NOT_ALLOWED", "Target IP address is not allowed.");
    return { ...target, address: literal.address, family: literal.family };
  }

  let answers: readonly string[];
  try {
    answers = await resolver.resolve(target.hostname);
  } catch (error) {
    if (error instanceof TargetError) throw error;
    throw new TargetError("TARGET_DNS_FAILED", "Target DNS resolution failed.");
  }

  if (answers.length === 0)
    throw new TargetError("TARGET_DNS_FAILED", "Target DNS returned no addresses.");

  const addresses = answers.map((answer) => {
    const parsed = parseIpLiteral(answer);
    if (parsed === null)
      throw new TargetError("TARGET_DNS_FAILED", "Target DNS returned an invalid address.");
    const allowed = target.kind === "public" ? isPublicIp(parsed) : isDemoIp(parsed);
    if (!allowed)
      throw new TargetError("TARGET_NOT_ALLOWED", "Target DNS returned a prohibited address.");
    return parsed;
  });

  const selected = addresses[0];
  if (selected === undefined)
    throw new TargetError("TARGET_DNS_FAILED", "Target DNS returned no addresses.");
  return { ...target, address: selected.address, family: selected.family };
}
