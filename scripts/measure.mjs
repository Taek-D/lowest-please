// 첫 화면의 숫자를 센다. 답 원문은 .cache/genrank에만 두고, 센 숫자만 data/measure.json에 남긴다.
// node scripts/measure.mjs            저장해 둔 답으로 다시 센다
// node scripts/measure.mjs --fetch    이번 주 답을 새로 받는다(지역 수만큼 한도를 쓴다)
import fs from "node:fs";
import { digest } from "../lib/digest.ts";
import { saysAnyPrice, saysCoffinPrice } from "../lib/says.ts";
import { inRegion, matchPlace } from "../lib/names.ts";
import { place, saidRooms, tidySaid } from "../lib/said.ts"; import { byTown, ladder, lowestOf } from "../lib/pick.ts"; import { cheapHomes } from "../lib/cheap.ts";
const root = new URL("..", import.meta.url), dir = new URL(".cache/genrank/", root);
fs.mkdirSync(dir, { recursive: true });
const J = (f) => JSON.parse(fs.readFileSync(new URL(f, root)));
const { homes } = J("data/homes.json"), regions = J("data/regions.json");
if (process.argv.includes("--fetch")) {
  const env = [".env.local", "../.env.local"].map((f) => { try { return fs.readFileSync(new URL(f, root), "utf8"); } catch { return ""; } }).join("\n");
  const key = process.env.GENRANK_API_KEY || (env.match(/^\s*GENRANK_API_KEY\s*=\s*["']?([^"'\s]+)/m) || [])[1];
  if (!key) { console.error("GENRANK_API_KEY가 없습니다."); process.exit(1); }
  const slugs = regions.map((r) => "services-care-funeral--" + r.slug);
  for (let i = 0; i < slugs.length; i += 10) {
    const r = await fetch(`https://www.genrank.com/api/v2/questions/results?language=ko&slugs=${slugs.slice(i, i + 10)}`, { headers: { Authorization: "Bearer " + key } });
    if (!r.ok) { console.error("응답", r.status); process.exit(1); }
    for (const x of (await r.json()).results) fs.writeFileSync(new URL(`q_${x.question.slug}_${x.week_start}.json`, dir), JSON.stringify(x));
  }
}
const all = [...new Map(fs.readdirSync(dir).map((f) => JSON.parse(fs.readFileSync(new URL(f, dir)))).map((q) => [q.question.slug + q.week_start, q])).values()];
const weeks = [...new Set(all.map((q) => q.week_start))].sort();
let answers = 0, priced = 0, wide = 0, vague = 0, names = 0, hit = 0; const surf = new Set(), found = new Map(), samples = [], near = [];
for (const q of all) {
  const d = digest(q); answers += d.answers; priced += d.priced;
  for (const r of q.responses) if (r.status === "ok" && r.response_text) { surf.add(r.model_id); if (saysAnyPrice(r.response_text)) wide++; if (/(비용|가격|요금|견적)[^.\n]{0,40}(확인|문의|비교)/.test(r.response_text)) vague++; if (saysCoffinPrice(r.response_text)) samples.push([q.question.slug.split("--")[1], q.week_start, r.model_id, (r.response_text.replace(/\*\*/g, "").match(/[^\n]*(?:수의|(?<![가-힣])관[\s,은과(])[^\n]*원[^\n]*/) || [""])[0].slice(0, 170)]); }
  if (q.week_start === weeks.at(-1)) { const reg = regions.find((r) => q.question.slug.endsWith("--" + r.slug)); const pool = homes.filter((h) => inRegion(h, reg)); for (const e of d.names.filter((x) => x.n4 >= 2)) { names++; const h = matchPlace(e.name, pool); if (h) { hit++; found.set(h.id, h); if (h.name.replace(/\s/g, "") !== e.name.replace(/\s/g, "")) near.push(e.name + " = " + h.name); } } }
}
// 빈소 평균: 값, AI, 주만 data/said.json에 남긴다.
const said = all.flatMap((q) => { const reg = regions.find((r) => q.question.slug.endsWith("--" + r.slug)); return saidRooms(q, reg.slug, homes.filter((h) => inRegion(h, reg))); }).sort((a, b) => a.id.localeCompare(b.id, "ko") || a.week.localeCompare(b.week));
fs.writeFileSync(new URL("data/said.json", root), JSON.stringify(said, null, 0));
const ids = [...new Set(said.map((s) => s.id))], pairs = ids.map((id) => ({ h: homes.find((h) => h.id === id), s: tidySaid(said.filter((x) => x.id === id))[0].won })).map((x) => ({ ...x, r: lowestOf(x.h.rooms) })).filter((x) => x.r && !byTown(x.h.rooms));
const band = (hour) => { const l = pairs.filter((x) => !!x.r.h === hour).map((x) => place(x.s, x.h.rooms.map((r) => r.p))); const c = (w) => l.filter((x) => x.where === w).length; return { homes: l.length, above: c("above"), inside: c("inside"), below: c("below"), sameAsMean: l.filter((x) => x.same).length }; };
const room = { said: ids.length, day: band(false), hour: band(true) };
room.byAi = Object.fromEntries([...new Set(said.map((s) => s.ai))].map((a) => [a, new Set(said.filter((s) => s.ai === a).map((s) => s.id)).size]).sort((x, y) => y[1] - x[1]));
// 비용이 낮다고 한 말: 집, AI, 주만 data/cheap.json에 남기고, 그 집의 제일 낮은 방이 지역 중간보다 낮은지 센다.
const regOf = (q) => regions.find((r) => q.question.slug.endsWith("--" + r.slug));
const cheap = all.flatMap((q) => cheapHomes(q, regOf(q).slug, homes.filter((h) => inRegion(h, regOf(q))))).sort((a, b) => a.id.localeCompare(b.id, "ko") || a.week.localeCompare(b.week) || a.ai.localeCompare(b.ai));
fs.writeFileSync(new URL("data/cheap.json", root), JSON.stringify(cheap, null, 0));
const told = { regions: 0, homes: 0, below: 0, middle: 0, above: 0, above5: 0, lowestNamed: 0, lowestTold: 0 };
for (const reg of regions) {
  const pool = homes.filter((h) => inRegion(h, reg)), l = ladder(pool); if (!l) continue; told.regions++;
  const ids = new Set(cheap.filter((c) => c.region === reg.slug).map((c) => c.id));
  for (const { h, p } of l.rows) if (ids.has(h.id)) { told.homes++; told[p < l.mid ? "below" : p > l.mid ? "above" : "middle"]++; if (p > l.mid * 1.05) told.above5++; if (process.argv.includes("--show")) console.log(reg.short, h.name, p, "중간", l.mid); }
  const named = new Set(all.filter((q) => regOf(q) === reg).flatMap((q) => digest(q).names.filter((n) => n.now > 0).map((n) => matchPlace(n.name, pool)?.id)));
  if (l.low.some((h) => named.has(h.id))) told.lowestNamed++; if (l.low.some((h) => ids.has(h.id))) told.lowestTold++;
}
// 첫 화면의 예. API 답을 받지 못할 때만 이 값을 쓴다.
const EX = { id: "천안의료원장례식장", region: "cheonan" }, eq = all.find((q) => q.week_start === weeks.at(-1) && regOf(q).slug === EX.region), ed = digest(eq), en = ed.names.find((n) => matchPlace(n.name, homes.filter((h) => inRegion(h, regOf(eq))))?.id === EX.id);
const example = { ...EX, week: ed.week, answers: ed.answers, now: en.now, n4: en.n4, t4: en.t4 };
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const F = [...found.values()], C = F.filter((h) => h.coffins.length > 1 && !h.coffins[0].q), S = F.filter((h) => h.shrouds.length > 1 && !h.shrouds[0].q);
// 같은 두께, 같은 나무 이름끼리의 차이. 배수가 나무 차이인지 값 차이인지 갈라 보려고 센다.
const same = homes.map((h) => h.coffins.filter((x) => x.t === 0.6 && /오동/.test(x.n + x.d + x.k) && !x.q)).filter((l) => l.length > 1);
const out = { told, example, room, sameThick: { homes: same.length, times: +med(same.map((l) => l.at(-1).p / l[0].p)).toFixed(2) }, weeks, answers, priced, anyWon: wide, askFirst: vague, services: surf.size, regions: regions.length, named: names, matched: hit, homes: F.length,
  coffin: { homes: C.length, times: +med(C.map((h) => h.coffins.at(-1).p / h.coffins[0].p)).toFixed(1), low: med(C.map((h) => h.coffins[0].p)), high: med(C.map((h) => h.coffins.at(-1).p)) },
  shroud: { homes: S.length, times: +med(S.map((h) => h.shrouds.at(-1).p / h.shrouds[0].p)).toFixed(1), low: med(S.map((h) => h.shrouds[0].p)), high: med(S.map((h) => h.shrouds.at(-1).p)) } };
fs.writeFileSync(new URL("data/measure.json", root), JSON.stringify(out, null, 1));
console.log(out); if (process.argv.includes("--show")) { console.log(samples.map((x) => x.join(" | ")).join("\n")); console.log(near.filter((_, i) => i % 3 === 0).slice(0, 60).join("\n")); }
