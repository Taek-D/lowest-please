// 공공데이터 원본(raw/)에서 화면에 쓸 data/homes.json과 data/regions.json을 만든다.
// raw/price.csv  보건복지부_장례식장 가격정보  https://www.data.go.kr/data/15178660/fileData.do
// raw/place.csv  보건복지부_장례식장 현황      https://www.data.go.kr/data/15143467/fileData.do
import fs from "node:fs";
import { isCoffin, isShroud, regroup, thickness } from "../lib/clean.ts"; import { isRoomRow, rooms as readRooms } from "../lib/rooms.ts";
const root = new URL("..", import.meta.url);
const read = (f) => new TextDecoder("euc-kr").decode(fs.readFileSync(new URL("raw/" + f, root)));
const csv = (t) => t.split(/\r?\n/).filter(Boolean).slice(1).map((l) => { const m = []; let c = "", q = false; for (const x of l) { if (x === '"') q = !q; else if (x === "," && !q) { m.push(c.trim()); c = ""; } else c += x; } m.push(c.trim()); return m; });
const tidy = (s) => (s === "null" || s === "." ? "" : s).replace(/\s+/g, " ").trim();
const price = csv(read("price.csv")).filter((r) => r.length >= 8), place = csv(read("place.csv"));
const byName = {}; for (const r of price) { const x = { group: r[3], kind: r[4], name: tidy(r[5]), detail: tidy(r[6]), price: Number(r[7].replace(/[^\d]/g, "")) || 0 }; x.group = regroup(x); (byName[r[2]] ||= []).push(x); }
const loc = {}; for (const l of place) (loc[l[2]] ||= []).push(l);
const uniq = (a) => [...new Map(a.map((x) => [x.name + "|" + x.detail + "|" + x.price, x])).values()].sort((x, y) => x.price - y.price);
// 읽어도 어떤 물건인지 정할 수 없던 줄. 화면에서 "직원에게 확인"으로 보인다.
const ask = JSON.parse(fs.readFileSync(new URL("data/ask.json", root))); const mark = (id, key, list) => { const a = ask[id]?.[key]; if (!a) return list; const hit = list.find((x) => x.p === a.price); if (!hit) throw new Error("ask.json과 가격표가 어긋남: " + id + " " + key); hit.q = a.why; return list; };
// 정부 현황 자료의 번호와 e하늘의 번호가 달라 어느 쪽이 맞는지 확인하지 못한 집. 번호를 싣지 않는다.
const HIDE_TEL = new Set(["수성요양병원장례식장"]);
const strip = (full) => full.replace(/\((주|유|재|의)\)|㈜|주식회사|유한회사/g, " ").replace(/\s+/g, " ").trim() || full;
const missing = []; const homes = []; const used = new Set(); let dup = 0, noPlace = 0, none = 0;
for (const [full, rows] of Object.entries(byName)) {
  const l = loc[full]; if (!l) { noPlace++; missing.push({ name: strip(full), why: "place", where: [] }); continue; } if (l.length > 1) { dup++; missing.push({ name: strip(full), why: "same", where: l.map((x) => x[0] + " " + x[1]) }); continue; }
  const [sido, sigungu, , addr, tel] = l[0];
  const name = strip(full);
  const slim = (r) => { const o = { n: r.name || r.kind, d: r.detail, k: r.kind, p: r.price }; if (r.group === "관") { const t = thickness(r); if (t) o.t = t; } return o; };
  const coffins = uniq(rows.filter(isCoffin)).map(slim), shrouds = uniq(rows.filter(isShroud)).map(slim);
  if (!coffins.length && !shrouds.length) { none++; missing.push({ name, why: "none", where: [sido + " " + sigungu] }); continue; }
  const other = uniq(rows.filter((r) => (/^(시설임대료|장례식장-시설이용료|안치실이용료|염습\/입관|수시\/초염)$/.test(r.group) || isRoomRow({ n: r.name, d: r.detail, p: r.price, g: r.group, k: r.kind })) && r.price > 0)).map((r) => ({ g: r.group, n: r.name || r.kind, d: r.detail, p: r.price }));
  let id = name.replace(/[^가-힣A-Za-z0-9]/g, ""); if (used.has(id)) id += "-" + sigungu.replace(/\s/g, ""); used.add(id);
  mark(id, "coffins", coffins); mark(id, "shrouds", shrouds);
  const rr = rows.map((x) => ({ n: x.name, d: x.detail, p: x.price, g: x.group, k: x.kind })); const r = readRooms(rr); const told = r.why ? "" : ask[id]?.rooms;
  const rooms = r.why || told ? [] : r.list.map((x) => ({ n: x.n, d: x.d, k: "", p: x.p, ...(x.unit === "시간" && { h: Math.round(x.p / 24) }), ...(x.c && { c: x.c }), ...(x.q && { q: x.q }) }));
  homes.push({ id, name, sido, sigungu, addr, tel: HIDE_TEL.has(id) ? "" : tel, rooms, ...((r.why || told) && { why: told || r.why }), coffins, shrouds, other });
}
fs.writeFileSync(new URL("data/homes.json", root), JSON.stringify({ priceDate: "2026-11-17", placeDate: "2026-04-01", homes }));
fs.writeFileSync(new URL("data/missing.json", root), JSON.stringify(missing, null, 1));
console.log("빈소 하루 값", homes.filter((h) => h.rooms.length).length, "곳, 같은 이름", missing.filter((x) => x.why === "same").length, "개에 시설", missing.filter((x) => x.why === "same").reduce((s, x) => s + x.where.length, 0), "곳");
if (fs.existsSync(new URL("raw/regions.json", root))) {
  const r = JSON.parse(fs.readFileSync(new URL("raw/regions.json", root))).regions; const by = Object.fromEntries(r.map((x) => [x.id, x]));
  fs.writeFileSync(new URL("data/regions.json", root), JSON.stringify(r.filter((x) => x.leaves.some((v) => v.key === "services-care-funeral")).map((x) => ({ slug: x.slug, name: x.name_ko, short: x.slug === "gg-gunpo" ? "군포" : x.slug === "gg-ilsan" ? "고양" : x.slug === "gg-bundang" ? "분당" : x.slug === "seoul-gwangjin" ? "광진" : x.slug === "seoul-seodaemun" ? "서대문" : x.aliases[0], parent: by[x.parent_id]?.name_ko ?? null, level: x.level })), null, 1));
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const c2 = homes.filter((h) => h.coffins.length > 1);
console.log(`장례식장 ${homes.length}곳 (뺀 것: 주소 없음 ${noPlace}, 같은 이름 여러 곳 ${dup}, 관·수의 없음 ${none})`);
console.log("관 두 가지 이상", c2.length, "제일 낮은 관 중앙", med(c2.map((h) => h.coffins[0].p)), "배수 중앙", med(c2.map((h) => h.coffins.at(-1).p / h.coffins[0].p)).toFixed(1));
console.log("두께 읽음", homes.flatMap((h) => h.coffins).filter((x) => x.t).length, "/", homes.flatMap((h) => h.coffins).length);

