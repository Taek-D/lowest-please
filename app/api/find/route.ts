import { findHomes, findMissing } from "../../../lib/homes";
import { lowestOf } from "../../../lib/pick";
export function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") || "").slice(0, 40);
  return Response.json({
    hits: findHomes(q).map((h) => ({ id: h.id, name: h.name, where: `${h.sido} ${h.sigungu}`, room: lowestOf(h.rooms)?.p ?? null, coffin: lowestOf(h.coffins)?.p ?? null })),
    missing: findMissing(q),
  }, { headers: { "Cache-Control": "public, max-age=3600" } });
}