// AI 답에서 읽은 빈소 평균을 등록된 집과 잇는다. 값, AI, 주만 남기고 문장은 남기지 않는다.
import { averages } from "./average.ts";
import { ALIAS } from "./alias.ts";
import { matchPlace, type Place } from "./names.ts";
export type Said = { id: string; won: number; about: boolean; ai: string; week: string; region: string };
type Q = { week_start: string; responses: { model_id: string; status: string; response_text?: string | null }[]; entities: { name: string }[] };
const LABEL: [RegExp, string][] = [[/naver-ai-overview/, "네이버 AI 브리핑"], [/naver-ai-mode/, "네이버 AI 탭"], [/google-ai-overview/, "Google AI 개요"], [/claude/, "Claude"], [/gpt/, "GPT"], [/gemini/, "Gemini"]];
export const aiName = (id: string) => LABEL.find(([re]) => re.test(id))?.[1] ?? id.split("/").at(-1)!;
export function saidRooms<T extends Place & { id: string }>(q: Q, region: string, pool: T[]): Said[] {
  const known = new Map<string, T>();
  for (const n of [...q.entities.map((e) => e.name), ...pool.map((h) => h.name), ...ALIAS.map((a) => a[0])]) { const h = matchPlace(n, pool); if (h) known.set(n, h); }
  const names = [...known.keys()]; const out = new Map<string, Said>();
  for (const r of q.responses) if (r.status === "ok" && r.response_text) for (const s of averages(r.response_text, names)) {
    const x = { id: known.get(s.name)!.id, won: s.won, about: s.about, ai: aiName(r.model_id), week: q.week_start, region };
    const k = x.id + x.won + x.ai; if (!out.has(k)) out.set(k, x);
  }
  return [...out.values()];
}
/** 새 주를 먼저, 같은 주에서는 자세한 값(어림이 아닌 값)을 먼저 놓는다. 어림값이 자세한 값과 1% 안이면 한 줄로 본다. */
export function tidySaid(list: Said[]): Said[] {
  const s = [...list].sort((a, b) => (a.week < b.week ? 1 : a.week > b.week ? -1 : Number(a.about) - Number(b.about)));
  return s.filter((x, i) => !s.slice(0, i).some((y) => Math.abs(x.won - y.won) <= y.won * 0.02));
}
/** AI가 말한 평균이 등록된 방들의 어디에 놓이는지. 5%와 30,000원을 넘게 벗어나야 밖으로 본다. */
export function place(said: number, rooms: number[]) {
  const max = Math.max(...rooms), min = Math.min(...rooms), mean = rooms.reduce((a, b) => a + b, 0) / rooms.length;
  return { where: said > max * 1.05 && said - max > 30_000 ? "above" as const : said < min * 0.95 && min - said > 30_000 ? "below" as const : "inside" as const, same: Math.abs(said - mean) <= mean * 0.05 };
}
