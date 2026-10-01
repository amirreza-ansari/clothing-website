import "server-only";
import { AppError, publicError } from "@/lib/errors";
import { siteOrigin } from "@/lib/site-origin";
import { authenticateTorob } from "./auth";
import { parseTorobRequest } from "./contract";
import { getTorobProducts } from "./products";

// Dependencies can be replaced in tests without any runtime authentication bypass.
export function createTorobHandler(dependencies = { authenticate: authenticateTorob, products: getTorobProducts, origin: siteOrigin }) {
  return async function POST(request: Request) {
    const headers = { "Cache-Control": "no-store" };
    try {
      const origin = dependencies.origin();
      await dependencies.authenticate(request, origin);
      if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
        throw new AppError("نوع محتوای درخواست باید application/json باشد.");
      }
      let body: unknown;
      try { body = await request.json(); }
      catch { throw new AppError("بدنه درخواست JSON معتبر نیست."); }
      const input = parseTorobRequest(body);
      return Response.json(await dependencies.products(input, origin), { headers });
    } catch (error) {
      const result = publicError(error);
      // No tokens, request bodies, database errors, or credentials in logs.
      if (result.status >= 500) console.error("Torob product feed failed.");
      return Response.json({ error: result.error }, { status: result.status, headers });
    }
  };
}
