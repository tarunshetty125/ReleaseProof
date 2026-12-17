import ipaddr from "ipaddr.js";

export type IpFamily = 4 | 6;

export interface ParsedIp {
  address: string;
  family: IpFamily;
}

const IPV4_PROHIBITED = [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/4",
  "240.0.0.0/4",
] as const;

const IPV6_PROHIBITED = [
  "::/128",
  "::1/128",
  "::/96",
  "::ffff:0:0/96",
  "64:ff9b::/96",
  "64:ff9b:1::/48",
  "100::/64",
  "2001:db8::/32",
  "2002::/16",
  "2001::/32",
  "fc00::/7",
  "fe80::/10",
  "ff00::/8",
] as const;

const IPV4_BLOCKS = IPV4_PROHIBITED.map((range) => ipaddr.IPv4.parseCIDR(range));
const IPV6_BLOCKS = IPV6_PROHIBITED.map((range) => ipaddr.IPv6.parseCIDR(range));
const DEMO_IPV4_ALLOWED = ["127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"].map(
  (range) => ipaddr.IPv4.parseCIDR(range),
);

export function parseIpLiteral(value: string): ParsedIp | null {
  const normalized = value.startsWith("[") && value.endsWith("]") ? value.slice(1, -1) : value;
  if (normalized.includes("%")) return null;

  try {
    const parsed = ipaddr.parse(normalized);
    return { address: parsed.toString(), family: parsed.kind() === "ipv4" ? 4 : 6 };
  } catch {
    return null;
  }
}

export function isPublicIp(ip: ParsedIp): boolean {
  const parsed = ipaddr.parse(ip.address);
  if (parsed.kind() === "ipv4") {
    return parsed.range() === "unicast" && !IPV4_BLOCKS.some((block) => parsed.match(block));
  }

  return parsed.range() === "unicast" && !IPV6_BLOCKS.some((block) => parsed.match(block));
}

export function isDemoIp(ip: ParsedIp): boolean {
  if (ip.family === 6) return ip.address === "::1";
  const parsed = ipaddr.IPv4.parse(ip.address);
  return DEMO_IPV4_ALLOWED.some((block) => parsed.match(block));
}
