export function siteOrigin(): string {
  const configured = process.env.APP_BASE_URL;
  if (!configured) {
    if (process.env.NODE_ENV === "production") throw new Error("APP_BASE_URL is not configured.");
    return "http://localhost:3000";
  }
  const url = new URL(configured);
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
    (process.env.NODE_ENV === "production" && url.protocol !== "https:")) {
    throw new Error("APP_BASE_URL must be an HTTPS origin.");
  }
  return url.origin;
}
