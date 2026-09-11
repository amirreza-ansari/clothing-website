import "server-only";

/**
 * Liara sometimes provides the S3 endpoint without a protocol in the console.
 * AWS SDK requires an absolute URL, so normalize it to HTTPS when missing.
 */
export function normalizeLiaraEndpoint(endpoint?: string): string | undefined {
  const trimmed = endpoint?.trim();
  if (!trimmed) return trimmed;

  const withoutTrailingSlash = trimmed.replace(/\/+$/, "");

  if (/^https?:\/\//i.test(withoutTrailingSlash)) {
    return withoutTrailingSlash;
  }

  return `https://${withoutTrailingSlash}`;
}
