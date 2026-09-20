import "server-only";
import { connectDB } from "./db";
import { productionConfigErrors } from "./production-config";
export async function readinessResponse(ping: () => Promise<unknown> = async () => {
  const connection = await connectDB();
  await connection.connection.db!.command({ ping: 1 }, { timeoutMS: 2000 });
}) {
  let ready = false;
  if (!productionConfigErrors().length) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([ping(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("deadline")), 3000); })]);
      ready = true;
    } catch { /* Only status leaves this endpoint. */ }
    finally { clearTimeout(timer); }
  }
  return Response.json({ status: ready ? "ready" : "unavailable" }, {
    status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" },
  });
}
