import { readCover } from "@/server/covers";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/covers/[id]">,
) {
  const { id } = await context.params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
    return new Response(null, { status: 404 });
  try {
    return new Response(await readCover(Number(id)), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
