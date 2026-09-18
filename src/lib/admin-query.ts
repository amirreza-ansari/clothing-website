import "server-only";
export function adminQuery(
  params: Record<string, string | string[] | undefined>,
) {
  const q = (typeof params.q === "string" ? params.q : "").trim().slice(0, 100);
  const status = typeof params.status === "string" ? params.status : "";
  const raw = Number(params.page);
  const page = Number.isSafeInteger(raw) && raw > 0 ? Math.min(raw, 100000) : 1;
  return {
    q,
    status,
    page,
    regex: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
    skip: (page - 1) * 20,
  };
}
export async function getAdminNow() {
  return new Date();
}
