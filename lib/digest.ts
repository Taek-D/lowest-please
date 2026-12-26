import { saysAnyPrice, saysCoffinPrice } from "./says.ts";

export type Digest = {
  slug: string; text: string; week: string; from: string; to: string; answers: number; priced: number; anyWon: number;
  names: { name: string; slug: string; now: number; n4: number; t4: number }[];
};
type Results = {
  question: { slug: string; text: string }; week_start: string;
  responses: { status: string; response_text?: string | null; entities: { id: string }[] }[];
  cells_4w: { from_week: string; to_week: string; cells: { entity_id: string; mentions: number; trials: number }[] };
  entities: { id: string; slug: string; name: string }[];
};
/** 답 원문은 세는 데만 쓰고 저장하거나 화면에 옮기지 않는다. */
export function digest(q: Results): Digest {
  const ok = q.responses.filter((r) => r.status === "ok" && r.response_text);
  const names = q.entities.map((e) => {
    const c = q.cells_4w.cells.filter((x) => x.entity_id === e.id);
    return { name: e.name, slug: e.slug, now: ok.filter((r) => r.entities.some((x) => x.id === e.id)).length, n4: c.reduce((s, x) => s + x.mentions, 0), t4: c.reduce((s, x) => s + x.trials, 0) };
  }).filter((x) => x.n4 > 0 || x.now > 0).sort((a, b) => b.n4 - a.n4 || b.now - a.now);
  return { slug: q.question.slug, text: q.question.text, week: q.week_start, from: q.cells_4w.from_week, to: q.cells_4w.to_week, answers: ok.length, priced: ok.filter((r) => saysCoffinPrice(r.response_text!)).length, anyWon: ok.filter((r) => saysAnyPrice(r.response_text!)).length, names };
}
