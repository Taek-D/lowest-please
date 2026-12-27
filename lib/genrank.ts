import "server-only";
import { unstable_cache } from "next/cache";
import { digest, type Digest } from "./digest";
import { homesIn, regionBySlug } from "./homes";
import { saidRooms, type Said } from "./said";
import { cheapHomes, type Cheap } from "./cheap";

// 고장 났을 때의 화면을 시험할 때만 GENRANK_API_URL로 가짜 서버를 가리킨다(scripts/fake-genrank.mjs).
const API = process.env.GENRANK_API_URL || "https://www.genrank.com/api/v2";
export const questionUrl = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
export const regionQuestion = (region: string) => questionUrl("services-care-funeral--" + region);
export const entityUrl = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
export type Region = Digest & { said: Said[]; cheap: Cheap[] };
export type Why = "no-key" | "busy" | "slow" | "empty" | "down";

async function load(region: string): Promise<Region> {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error("NO_KEY");
  const r = await fetch(`${API}/questions/services-care-funeral--${region}/results?language=ko`, {
    headers: { Authorization: `Bearer ${key}` }, cache: "no-store", signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw new Error("GENRANK_" + r.status);
  const q = await r.json(), d = digest(q), pool = homesIn(regionBySlug(region)!);
  if (!d.answers) throw new Error("EMPTY"); // 새 주를 재는 중이면 답이 비어 있을 수 있다. 저장하지 않고 다시 읽는다.
  return { ...d, said: saidRooms(q, region, pool), cheap: cheapHomes(q, region, pool) };
}
// 지역 하나에 요청 한 건. 답은 매주 일요일에 새로 재므로 이틀 저장한다. 실패는 저장하지 않는다.
const cached = unstable_cache(load, ["funeral-region-v5"], { revalidate: 172800, tags: ["genrank"] });
// 실패한 화면이 30분 동안 남지 않게, 실패했을 때만 이 화면의 저장 시간을 1분으로 줄인다.
const soon = unstable_cache(async () => 1, ["retry-soon"], { revalidate: 60 });

export async function regionAnswers(region: string): Promise<{ ok: true; data: Region } | { ok: false; why: Why }> {
  try { return { ok: true, data: await cached(region) }; }
  catch (e) { await soon(); const x = e as Error, m = String(x?.message); return { ok: false, why: m === "NO_KEY" ? "no-key" : m === "GENRANK_429" ? "busy" : m === "EMPTY" ? "empty" : x?.name === "TimeoutError" || /timeout/i.test(m) ? "slow" : "down" }; }
}