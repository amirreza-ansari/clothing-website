import { isEnamadVerificationFilename } from "@/lib/enamad";
import { getSiteContent } from "@/lib/site-content";

export const dynamic = "force-dynamic";

function emptyResponse(status: number) {
  return new Response(null, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  if (!isEnamadVerificationFilename(filename)) return emptyResponse(404);
  try {
    const content = await getSiteContent();
    return emptyResponse(filename === content.enamadVerificationFilename ? 200 : 404);
  } catch {
    return emptyResponse(503);
  }
}

export const HEAD = GET;
