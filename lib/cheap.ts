// AI 답에서 "이 집은 비용이 낮다"는 말을 읽는다. 집, AI, 주만 남기고 문장은 남기지 않는다.
// 어느 집을 두고 한 말인지 하나로 정해지지 않으면 버린다.
import { ALIAS } from "./alias.ts";
import { clean, spans } from "./average.ts";
import { matchPlace, type Place } from "./names.ts";
import { aiName } from "./said.ts";
export type Cheap = { id: string; ai: string; week: string; region: string };
const COST = "(?:비용|가격|요금|이용료|사용료|빈소료|빈소비|견적)";
const LOW = new RegExp(`저렴|경제적(?:인|이|으로)|합리적인?[^.\\n]{0,8}${COST}|${COST}[^.\\n]{0,24}(?:합리적|부담이? ?(?:적|덜|낮)|낮은)|낮은 (?:빈소 ?)?${COST}|비용 ?부담[을이]? ?(?:적|덜|낮)`, "g");
// 무빈소나 화장 값, 고르는 사람의 조건, 한 집이 아니라 종류를 두고 한 말은 세지 않는다.
const NOT = /무빈소|비싼|화장장 |목록에서는|조건|우선순위|원하|원한다면|대체로|(?:공설|공설 장례식장|공공 장례식장|병원 장례식장|병원 부설)은|공설 시설의 경우|경우에는|경우\s*$|적은 곳\s*$|비용\)\s*$|장례식장들|식당|음식|매점|고려하신다면|확인이 필요/;
const NEXT_TO = /^\s*(?:인근|옆|근처|바로|맞은편|에서 가까)/;
// "공공 의료기관 장례식장으로", "심장전문병원으로"처럼 집을 설명하는 말. 다른 집 이름으로 보지 않는다.
const KIND = /^(?:공공|지방|종합|지역|일반|사설|민간|공설|전문|심장|대학|대형)*\s?(?:의료기관|전문병원|의료원|병원)?\s?(?:장례식장|병원|의료원)$/;
export const saysLow = (text: string, known: string[]) => [...new Set(lowLines(text, known).map((x) => x.name))];
export function lowLines(text: string, known: string[]): { name: string; line: string }[] {
  const names = [...new Set(known)].filter((n) => n.replace(/\s/g, "").length >= 4).sort((a, b) => b.length - a.length);
  const out: { name: string; line: string }[] = []; let head: { name: string; at: number } | null = null;
  clean(text).split("\n").forEach((line, li) => {
    const sp = spans(line, names).filter((x) => !NEXT_TO.test(line.slice(x.end)) && (x.name || !KIND.test(line.slice(x.at, x.end).trim())));
    if (!/^\s*#/.test(line) && !NOT.test(line)) for (const m of line.matchAll(LOW)) {
      const left = sp.filter((x) => x.at < m.index), near = left.at(-1), before = left.at(-2);
      if (near && before && before.name !== near.name && /^[\s,·과와및]*$/.test(line.slice(before.end, near.at))) continue; // 두 집을 묶어 한 말
      const name = near ? near.name : head && li - head.at <= 6 && sp.every((x) => x.name === head!.name) ? head.name : "";
      if (name) out.push({ name, line });
    }
    if (sp.length) { const k = new Set(sp.map((x) => x.name)); head = { name: k.size === 1 || /^\s*(?:[#\-*\d.]|\[)/.test(line) ? sp[0].name : "", at: li }; }
    else if (/^\s*#/.test(line)) head = null;
  });
  return out;
}
type Q = { week_start: string; responses: { model_id: string; status: string; response_text?: string | null }[]; entities: { name: string }[] };
export function cheapHomes<T extends Place & { id: string }>(q: Q, region: string, pool: T[]): Cheap[] {
  const known = new Map<string, T>();
  for (const n of [...q.entities.map((e) => e.name), ...pool.map((h) => h.name), ...ALIAS.map((a) => a[0])]) { const h = matchPlace(n, pool); if (h) known.set(n, h); }
  const out = new Map<string, Cheap>();
  for (const r of q.responses) if (r.status === "ok" && r.response_text) for (const n of saysLow(r.response_text, [...known.keys()])) {
    const x = { id: known.get(n)!.id, ai: aiName(r.model_id), week: q.week_start, region }; out.set(x.id + x.ai, x);
  }
  return [...out.values()];
}