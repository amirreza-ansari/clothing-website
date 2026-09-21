import "server-only";
import dns from "node:dns/promises";
import https from "node:https";
import { BlockList, isIP } from "node:net";
import { productImageSourceUrl } from "@/lib/product-image-url";

const blocked = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24],
  ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(address, prefix, "ipv4");
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
blocked.addSubnet("2001::", 23, "ipv6");
blocked.addSubnet("2001:db8::", 32, "ipv6");
blocked.addSubnet("2002::", 16, "ipv6");
blocked.addSubnet("3fff::", 20, "ipv6");

export function isPublicImageAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  return family === 6 && globalV6.check(address, "ipv6") && !blocked.check(address, "ipv6");
}

/** Bounded HTTPS GET, with DNS pinning and validation again on every redirect. */
export async function fetchProductImageSource(input: string, kind: "page" | "image", timeoutMs = 10000, completePage = false) {
  const signal = AbortSignal.timeout(timeoutMs);
  const limit = kind === "page" ? (completePage ? 4 : 1) * 1024 * 1024 : 10 * 1024 * 1024;
  let current = input;
  for (let redirects = 0; redirects <= 3; redirects++) {
    const safe = productImageSourceUrl(current);
    if (!safe) throw new Error("unsafe_url");
    const url = new URL(safe);
    // DNS lookup itself has no AbortSignal, so bound it separately with the same deadline.
    const addresses = await new Promise<Awaited<ReturnType<typeof resolveAddresses>>>((resolve, reject) => {
      const abort = () => reject(new Error("remote_timeout"));
      if (signal.aborted) return abort();
      signal.addEventListener("abort", abort, { once: true });
      resolveAddresses(url.hostname).then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
    });
    if (!addresses.length || addresses.some(({ address }) => !isPublicImageAddress(address))) throw new Error("unsafe_address");
    const pinned = addresses.find(({ family }) => family === 4) ?? addresses[0];
    const result = await new Promise<{ body: Buffer; contentType: string; location?: string }>((resolve, reject) => {
      const request = https.get(url, {
        agent: false, signal, family: pinned.family,
        // Keep TLS/SNI on the original hostname while connecting only to the checked address.
        lookup: (_hostname, _options, callback) => callback(null, pinned.address, pinned.family),
        headers: { Accept: kind === "page" ? "text/html,application/xhtml+xml" : "image/*", "Accept-Encoding": "identity", "User-Agent": "Lapiran-Product-Images/1.0" },
      }, (response) => {
        const status = response.statusCode ?? 0;
        if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
          response.destroy();
          resolve({ body: Buffer.alloc(0), contentType: "", location: response.headers.location });
          return;
        }
        const contentType = (response.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
        if (status !== 200 || (kind === "page" ? !["text/html", "application/xhtml+xml"].includes(contentType) : !/^image\/(jpeg|jpg|png|webp|avif|gif)$/.test(contentType))
          || (kind === "image" && Number(response.headers["content-length"]) > limit)
          || (response.headers["content-encoding"] && response.headers["content-encoding"] !== "identity")) {
          response.destroy(); reject(new Error("invalid_remote_response")); return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          const remaining = limit - size;
          size += chunk.length;
          if (size > limit) {
            if (kind === "page" && !completePage) {
              // Share metadata is usually in the head; a bounded prefix is sufficient.
              chunks.push(chunk.subarray(0, remaining));
              resolve({ body: Buffer.concat(chunks), contentType });
            } else reject(new Error("remote_too_large"));
            response.destroy();
          } else chunks.push(chunk);
        });
        response.on("end", () => resolve({ body: Buffer.concat(chunks), contentType }));
        response.on("error", reject);
        response.on("aborted", () => reject(new Error("remote_aborted")));
      });
      request.on("error", reject);
    });
    if (result.location) { current = new URL(result.location, url).href; continue; }
    return { ...result, url: url.href };
  }
  throw new Error("too_many_redirects");
}

function resolveAddresses(hostname: string) {
  return dns.lookup(hostname, { all: true, verbatim: true });
}
