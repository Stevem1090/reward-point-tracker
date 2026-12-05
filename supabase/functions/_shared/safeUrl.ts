/** Validates outbound URLs against SSRF (private/loopback/link-local/metadata IPs & hosts). */

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.goog",
  "metadata",
  "instance-data",
]);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIpv6(raw: string): boolean {
  const ip = raw.toLowerCase().replace(/^\[|\]$/g, "");
  if (ip === "::" || ip === "::1") return true;
  if (ip.startsWith("::ffff:")) {
    const mapped = ip.slice(7);
    if (/^\d+\.\d+\.\d+\.\d+$/.test(mapped)) return isPrivateIpv4(mapped);
    return true;
  }
  const firstGroup = parseInt(ip.split(":")[0] || "0", 16);
  if (Number.isNaN(firstGroup)) return true;
  if ((firstGroup & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((firstGroup & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((firstGroup & 0xff00) === 0xff00) return true; // ff00::/8 multicast
  return false;
}

function isPrivateIp(host: string): boolean {
  const clean = host.replace(/^\[|\]$/g, "");
  if (/^\d+\.\d+\.\d+\.\d+$/.test(clean)) return isPrivateIpv4(clean);
  if (clean.includes(":")) return isPrivateIpv6(clean);
  return false;
}

function isIpLiteral(host: string): boolean {
  const clean = host.replace(/^\[|\]$/g, "");
  return /^\d+\.\d+\.\d+\.\d+$/.test(clean) || clean.includes(":") || /^\d+$/.test(clean) || /^0x[0-9a-f]+$/i.test(clean);
}

export async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http and https URLs are allowed");
  }
  if (parsed.username || parsed.password) {
    throw new Error("URLs with embedded credentials are not allowed");
  }
  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    throw new Error("Non-standard ports are not allowed");
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || BLOCKED_HOSTNAMES.has(host) || /\.(local|internal|localhost|lan|home|corp|intranet)$/.test(host)) {
    throw new Error("URL host is not allowed");
  }
  if (isIpLiteral(host)) {
    if (isPrivateIp(host)) throw new Error("Private or reserved IP addresses are not allowed");
    return parsed;
  }
  const resolved: string[] = [];
  for (const recordType of ["A", "AAAA"] as const) {
    try {
      const records = await Deno.resolveDns(host, recordType);
      resolved.push(...records);
    } catch {
      // Record type may not exist for this host
    }
  }
  if (resolved.length === 0) {
    throw new Error("Could not resolve URL host");
  }
  for (const ip of resolved) {
    if (isPrivateIp(ip)) throw new Error("URL resolves to a private or reserved address");
  }
  return parsed;
}

export async function safeFetch(
  rawUrl: string,
  init: RequestInit & { maxRedirects?: number; timeoutMs?: number } = {},
): Promise<Response> {
  const { maxRedirects = 3, timeoutMs = 10_000, ...fetchInit } = init;
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await validatePublicUrl(currentUrl);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetch(validated.toString(), {
        ...fetchInit,
        redirect: "manual",
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      await res.body?.cancel();
      if (!loc || hop === maxRedirects) throw new Error("Too many redirects");
      currentUrl = new URL(loc, validated).toString();
      continue;
    }
    return res;
  }
  throw new Error("Too many redirects");
}