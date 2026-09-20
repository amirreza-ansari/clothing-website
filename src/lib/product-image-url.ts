/** Shared URL checks; the server additionally resolves and pins public DNS addresses. */
export function productImageSourceUrl(value: unknown, base?: string): string | null {
  if (typeof value !== "string" || !value.trim() || value.length > 4000) return null;
  try {
    const url = new URL(value, base);
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return null;
    const host = url.hostname.toLowerCase();
    if (!host.includes(".") || host.endsWith(".") || /^\[|^[\d.]+$/.test(host)
      || /\.(?:localhost|local|internal|test|invalid|example)$/.test(host)) return null;
    url.hash = "";
    return url.href;
  } catch { return null; }
}
