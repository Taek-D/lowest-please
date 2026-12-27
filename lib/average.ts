// AI 답에서 "이 집 빈소 평균은 얼마"라는 값을 읽는다. 값과 집만 돌려주고 문장은 돌려주지 않는다.
// 어느 집 값인지 하나로 정해지지 않으면 버린다.
const AVG = /평균[^\d\n]{0,18}?(\d[\d,.]*)\s*(만\s*(\d)\s*천|만\s*(\d{4})|만|천)?\s*원(대)?/g;
const FACILITY = /[가-힣A-Za-z0-9]+[ ]?(?:장례식장|장례예식장|장례문화원|장례문화센터|장례타운|장례원|의료원|국화원|쉴낙원|추모공원|영락공원|상복공원)|[가-힣A-Za-z0-9]{2,}병원/g;
// "대학병원 장례식장으로", "전문 장례식장이며"처럼 집을 설명하는 말은 다른 집 이름이 아니다.
const PLAIN = /^(?:전문|대학|종합|요양|일반|대형|소형|공설|사설|공공|시립|도립|민간|개인|부설|부속|병원|대학병원|종합병원|요양병원|공공의료원|있는|내|이|그|해당|다른|같은|지역|소규모|직영|운영|장례)+[ ]?(?:병원|장례식장|의료원|장례문화원)?$/;
const OTHER = /무빈소|가족장|일반장|직접장|장례비|장례 ?비용|총|3일장|전체|지역|도시|전국|시내|구내|식대|음식|객단가|화장/;
export type Span = { at: number; end: number; name: string };
export type Said = { name: string; won: number; about: boolean };

export const clean = (t: string) => t.replace(/https?:\/\/\S+/g, " ").replace(/\*\*/g, "");
const amount = (m: RegExpMatchArray) => { const n = Number(m[1].replace(/,/g, "")); return m[4] ? n * 1e4 + Number(m[4]) : m[2]?.startsWith("만") ? n * 1e4 + (m[3] ? Number(m[3]) * 1e3 : 0) : m[2] === "천" ? n * 1e3 : n; };
export function spans(line: string, names: string[]): Span[] {
  let s = line; const out: Span[] = [];
  for (const n of names) { const re = new RegExp(n.replace(/\s/g, "").split("").map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*"), "g"); s = s.replace(re, (x: string, at: number) => { out.push({ at, end: at + x.length, name: n }); return "\u0001".repeat(x.length); }); }
  for (const m of s.replace(/\([^()]*\)/g, (x) => " ".repeat(x.length)).matchAll(FACILITY)) if (!PLAIN.test(m[0].trim())) out.push({ at: m.index, end: m.index + m[0].length, name: "" }); // 모르는 집
  return out.sort((a, b) => a.at - b.at);
}
/** names에는 그 지역에서 알려진 집 이름만 넣는다. */
export function averages(text: string, known: string[]): Said[] {
  const names = [...new Set(known)].filter((n) => n.replace(/\s/g, "").length >= 4).sort((a, b) => b.length - a.length);
  const out: Said[] = []; let head: { name: string; at: number } | null = null;
  clean(text).split("\n").forEach((line, li) => {
    const sp = spans(line, names);
    for (const m of line.matchAll(AVG)) {
      const won = amount(m); if (won < 50_000 || won > 6_000_000) continue;
      const left = sp.filter((x) => x.at < m.index); const near = left.at(-1);
      const seg = line.slice(near ? near.end : 0, m.index + m[0].length);
      if (OTHER.test(seg.replace(/무빈소[^.]*\./g, ""))) continue;
      if (!/빈소/.test(seg) && !/빈소[^\n]{0,20}평균|평균[^\n]{0,8}빈소/.test(line)) continue;
      // 이름이 앞에 없으면 바로 위 제목의 집. 뒤에 모르는 집이 끼어 있으면 버린다.
      const name = near ? near.name : head && li - head.at <= 8 ? head.name : ""; if (!name) continue;
      out.push({ name, won, about: !!m[5] || /약|정도|안팎|수준/.test(seg.slice(-24)) });
    }
    if (sp.length) { const k = new Set(sp.map((x) => x.name)); const first = sp[0].name; head = k.size === 1 || /^\s*(?:[#\-*\d.]|\[)/.test(line) ? { name: first, at: li } : { name: "", at: li }; }
    else if (/^\s*#/.test(line)) head = null;
  });
  return out;
}
