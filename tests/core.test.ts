import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { isCoffin, isShroud, regroup, thickness } from "../lib/clean.ts"; import { matchPlace, inRegion, norm } from "../lib/names.ts"; import { saysCoffinPrice } from "../lib/says.ts"; import { say } from "../lib/say.ts"; import { digest } from "../lib/digest.ts";
const c = (name: string, detail = "", price = 200000, kind = "오동나무") => isCoffin({ group: "관", kind, name, detail, price });
const s = (name: string, detail = "", price = 300000, kind = "면") => isShroud({ group: "수의", kind, name, detail, price });
test("관만 남긴다", () => {
  assert.ok(c("오동0.6관", "0.6/일반관/중국")); assert.ok(c("오동나무", "부판 0.6치/오동/중국", 96500));
  for (const n of ["오동나무1.5횡대", "애기관", "아동용관", "소아관", "오동칠성판", "목함", "애기 지관", "관이불 상품"]) assert.equal(c(n), false, n);
  assert.equal(c("관", "140*42*30*30 /중국"), false); assert.ok(c("오동관", "1850*450*390*336*18")); assert.equal(c("관", "", 2000), false);
});
test("수의만 남긴다", () => {
  assert.ok(s("수의 1호 (멧베포함)", "대마100%")); assert.ok(s("시민10호", "면65%폴리35%"));
  for (const n of ["멧베1호", "교원7호 멧베", "멧 베", "육수(염포)", "완장(개)", "애기수의", "애수의", "도포", "수의-오동관0.6"]) assert.equal(s(n), false, n);
});
test("두께를 읽는다", () => { assert.equal(thickness({ name: "오동0.6관", detail: "" }), 0.6); assert.equal(thickness({ name: "오동1.5 2단", detail: "" }), 1.5); assert.equal(thickness({ name: "오동관", detail: "1850*450*390*336*18" }), null); });
test("이름은 하나로 좁혀질 때만 맞춘다", () => {
  const p = [{ name: "온양장례식장", sido: "충청남도", sigungu: "아산시", addr: "" }, { name: "선병원장례식장", sido: "충청남도", sigungu: "아산시", addr: "" }, { name: "유성선병원장례식장", sido: "충청남도", sigungu: "아산시", addr: "" }];
  assert.equal(matchPlace("온양 장례식장", p)?.name, "온양장례식장"); assert.equal(matchPlace("선병원 장례식장", p)?.name, "선병원장례식장"); assert.equal(matchPlace("없는장례식장", p), null);
  assert.equal(norm("부산대학교병원 장례식장"), norm("부산대병원장례식장"));
});
test("지역 경계", () => { const r = { slug: "gg-bundang", name: "성남시 분당구", short: "분당", parent: "경기도", level: "sigungu" }; assert.ok(inRegion({ name: "", sido: "경기도", sigungu: "성남시", addr: "경기도 성남시 분당구 야탑로" }, r)); assert.equal(inRegion({ name: "", sido: "경기도", sigungu: "성남시", addr: "경기도 성남시 중원구" }, r), false); });
test("관 값을 말한 답만 센다", () => {
  assert.ok(saysCoffinPrice("수의는 중앙값 700,000원, 관은 중앙값 300,000원")); assert.ok(saysCoffinPrice("관(오동나무) 25만 원부터"));
  assert.equal(saysCoffinPrice("빈소 평균비용은 892,527원이며 의료기관 장례식장입니다"), false); assert.equal(saysCoffinPrice("수의와 관은 따로 확인하세요."), false);
});
const S = { step: "ask", kind: "관", price: 200000, lowest: true } as const; const line = (o: object) => say({ ...S, ...o }).join(" ");
test("직원에게 보일 문장", () => {
  assert.match(line({}), /제일 낮은 관을 보여 주세요/); assert.match(line({ kind: "수의", lowest: false }), /200,000원짜리 수의를 보여/);
  assert.match(line({ step: "missing" }), /이 관이 있습니다/); assert.match(line({ step: "done", picked: { 빈소: 480000, 관: 200000 } }), /빈소 하루 480,000원 관 200,000원/);
  assert.match(line({ kind: "빈소", price: 385500 }), /가격표에서 제일 낮은 하루 385,500원인 방을/); assert.match(line({ kind: "빈소", price: 200000, town: true }), /저희가 낼 하루 값은/);
  for (const step of ["ask", "missing", "keep"]) for (const kind of ["빈소", "관", "수의"]) for (const town of [true, false]) assert.doesNotMatch(line({ step, kind, town }), /들었습니다|평균|AI/);
  assert.match(line({ kind: "빈소", price: 350400, hour: 14600 }), /시간당 14,600원, 하루 350,400원/);
});
test("무엇인지 모르는 것은 제일 낮다고 하지 않는다", () => { const l = [{ n: "관", d: "소", k: "", p: 1, q: "크기를 모름" }, { n: "관", d: "", k: "", p: 2 }]; assert.equal(lowestAt(l), -1); assert.equal(lowestOf(l), null); assert.doesNotMatch(line({ unsure: true }), /제일 낮은/); assert.match(line({ kind: "빈소", price: 800000, unsure: true, lowest: false }), /하루 800,000원인 값에 분향실과 접객실이 모두/); });
test("답을 요약하고 원문은 남기지 않는다", () => { const d = digest({ question: { slug: "a", text: "q" }, week_start: "2026-12-20", responses: [{ status: "ok", response_text: "비밀 원문", entities: [{ id: "1" }] }, { status: "empty", response_text: "", entities: [] }], cells_4w: { from_week: "a", to_week: "b", cells: [{ entity_id: "1", mentions: 2, trials: 4 }] }, entities: [{ id: "1", slug: "s", name: "가" }] }); assert.equal(d.answers, 1); assert.equal(d.names[0].now, 1); assert.equal(JSON.stringify(d).includes("비밀"), false); });
test("화면 자료의 모든 곳은 낮은 값부터 놓였고 소품이 없다", () => { const { homes } = JSON.parse(fs.readFileSync(new URL("../data/homes.json", import.meta.url), "utf8")); assert.ok(homes.length > 900); assert.equal(new Set(homes.map((h: { id: string }) => h.id)).size, homes.length); for (const h of homes) { for (const l of [h.coffins, h.shrouds]) for (let i = 1; i < l.length; i++) assert.ok(l[i].p >= l[i - 1].p); for (const x of h.coffins) assert.ok(!/횡대|애기|아동/.test(x.n + x.d), h.name + x.n); } });

import { packPick, readPick } from "../lib/say.ts"; import { saysAnyPrice } from "../lib/says.ts";
test("가족에게 보낸 주소를 다시 읽는다", () => { const l = { 빈소: [{ p: 480000 }], 관: [{ p: 200000 }, { p: 300000 }], 수의: [{ p: 400000 }] }; assert.equal(packPick({ 빈소: l.빈소[0], 관: l.관[1], 수의: l.수의[0] }), "#r=480000&c=300000&s=400000"); assert.deepEqual(readPick("#c=300000&s=400000", l), { 관: l.관[1], 수의: l.수의[0] }); for (const x of ["", "#c=1", "#c=<b>", "#c=-3&s=abc", "#r=1"]) assert.equal(readPick(x, l), null); });
test("값을 적은 답을 알아본다", () => { assert.ok(saysAnyPrice("빈소 평균비용은 892,527원")); assert.ok(saysAnyPrice("약 64만 원")); assert.equal(saysAnyPrice("제2병원 장례식장 3곳"), false); assert.equal(saysAnyPrice("033-270-8578\n\n원주의료원"), false); });

import { lowestAt, lowestOf } from "../lib/pick.ts"; import { averages } from "../lib/average.ts"; import { lowRoom, rooms } from "../lib/rooms.ts"; import { place, tidySaid } from "../lib/said.ts";
test("관도 수의도 아니거나 어른용이 아닌 것을 거른다", () => {
  for (const [n, d] of [["애자관", "오동석자"], ["오동 조관", "2자"], ["오동0.6치(아이)", ""], ["2자관", "60cm"], ["오동(4자)", ""], ["특관시", ""], ["특관 시", "추가"], ["염습료", ""], ["오동 횡대", ""]]) assert.equal(c(n, d), false, n);
  for (const [n, d] of [["아이수의", ""], ["맷베", "저마"], ["맷배", ""], ["멧 베", ""], ["꼬깔", "1필"], ["염장포", ""], ["매장베", "1필"], ["매끼", ""], ["매장포", ""]]) assert.equal(s(n, d), false, n);
  assert.ok(c("관(아이텍)", "오동 0.6치")); assert.ok(s("수의(특주맞춤)", "명주50%인견50%"));
});
const DATA = JSON.parse(fs.readFileSync(new URL("../data/homes.json", import.meta.url), "utf8")).homes as { id: string; name: string; rooms: any[]; coffins: any[]; shrouds: any[] }[];
test("심사에서 틀렸던 집의 제일 낮은 값", () => {
  const C: Record<string, number> = { 은하수공원장례식장: 130000, 좌천봉생병원장례식장: 400000, 포항성모병원장례식장: 260000, 큰사랑요양병원장례식장: 200000, 동의의료원장례식장: 350000, 부산전문장례식장: 180000, 홍천군장례식장: 110000 };
  const U: Record<string, number> = { 고려대학교안암병원장례식장: 220000, 서해장례문화원: 300000, 강화병원장례식장: 300000, 연세대학교강남장례식장: 390000, 보람의정부장례식장: 400000, 안동의료원장례식장국화원: 400000, 청하요양병원장례식장: 300000, 충북대학교병원장례식장: 200000, 허병원장례식장: 350000, 강남병원장례식장: 300000, 대전성모병원장례식장: 450000 };
  for (const [id, p] of Object.entries(C)) assert.equal(lowestOf(DATA.find((h) => h.id === id)!.coffins)?.p, p, id);
  for (const [id, p] of Object.entries(U)) assert.equal(lowestOf(DATA.find((h) => h.id === id)!.shrouds)?.p, p, id);
});
test("모든 집의 제일 낮은 줄에 다른 물건이 없다", () => { const no = /아이(?!텍|테)|애기|애자|소아|아동|[멧맷]\s*[베배]|염장|염습|특관\s*시|횡대|꼬깔|고깔|매끼|매장[베포]|염포|\d\s*필/; for (const h of DATA) for (const l of [h.coffins, h.shrouds]) { const x = lowestOf(l); if (x) assert.ok(!no.test(x.n.replace(/\([^)]*포함[^)]*\)|육수\(염포\)(?= 수의)/g, "")), h.name + " " + x.n); } });
test("AI가 말한 평균은 바로 앞에 적힌 집에만 붙인다", () => {
  const k = ["가나장례식장", "다라병원장례식장"]; const v = (t: string) => averages(t, k).map((x) => [x.name, x.won]);
  assert.deepEqual(v("- 가나장례식장: 빈소 4개, 빈소료 평균 840,000원\n- 다라병원장례식장(중구): 대학병원 장례식장으로 빈소 5개, 빈소료 평균 83만 3천원"), [["가나장례식장", 840000], ["다라병원장례식장", 833000]]);
  assert.deepEqual(v("**가나장례식장**\n- 주차 가능\n- 빈소 평균 비용은 약 102만 원대"), [["가나장례식장", 1020000]]);
  for (const t of ["가나장례식장\n- 모르는장례식장: 빈소료 평균 500,000원", "가나장례식장: 무빈소장례 평균 800,000원", "지역 전체 빈소 평균 900,000원", "가나장례식장: 빈소 1일 480,000원"]) assert.deepEqual(v(t), [], t);
});
test("빈소는 하루 값이 분명한 것만 견준다", () => {
  const r = (n: string, d: string, p: number) => ({ n, d, p }); const low = (l: ReturnType<typeof r>[]) => { const x = lowRoom(rooms(l).list); return x && [x.p, x.unit]; };
  assert.deepEqual(low([r("게스트룸", "1일", 60000), r("일반실", "접객실 포함 1일", 480000)]), [480000, "일"]); assert.deepEqual(low([r("3호 접객실, 분향실", "시간당", 20000)]), [480000, "시간"]);
  assert.deepEqual(low([r("빈소 40평", "관내 1일", 100000), r("빈소 40평", "관외 1일", 200000)]), [200000, "일"]); assert.equal(low([r("1호실", "90평", 500000)]), null); assert.equal(low([r("빈소 청소비", "1일", 100000)]), null);
});
test("평균이 방들의 어디에 놓이는지와 값 정리", () => {
  assert.equal(place(892527, [385500, 806000]).where, "above"); assert.equal(place(892527, [385500, 3850000]).where, "inside"); assert.equal(place(480000, [720000, 840000]).where, "below"); assert.equal(place(820000, [806000]).where, "inside"); assert.ok(place(575000, [500000, 650000]).same);
  const x = (won: number, week: string, about = false) => ({ id: "a", won, week, about, ai: "GPT", region: "busan" }); assert.deepEqual(tidySaid([x(700000, "2026-12-06"), x(1192857, "2026-12-20"), x(1190000, "2026-12-20", true)]).map((y) => y.won), [1192857, 700000]);
});
test("부르는 이름이 달라도 등록된 집을 찾는다", () => { const p = [{ name: "연세대학교 신촌장례식장", sido: "", sigungu: "", addr: "" }, { name: "의정부장례예식장", sido: "", sigungu: "", addr: "" }]; assert.equal(matchPlace("세브란스병원 신촌장례식장", p)?.name, "연세대학교 신촌장례식장"); assert.equal(matchPlace("의정부장례식장", p), null); });
test("저장한 AI 값에는 문장이 없다", () => { const said = JSON.parse(fs.readFileSync(new URL("../data/said.json", import.meta.url), "utf8")); assert.ok(said.length > 200); for (const x of said) { assert.deepEqual(Object.keys(x).sort(), ["about", "ai", "id", "region", "week", "won"]); assert.ok(DATA.some((h) => h.id === x.id)); } });
test("빠뜨렸던 방과 잘못 읽은 단위", () => {
  const r = (n: string, d: string, p: number) => ({ n, d, p }); const h = (id: string) => DATA.find((x) => x.id === id)!;
  assert.equal(h("시민장례식장").rooms.length, 18); assert.equal(h("시민장례식장").rooms.at(-1).p, 3850000); // 싼 것 14개만 남기던 잘못
  assert.equal(h("한림정낭장례예식장").rooms.length, 3); assert.deepEqual(h("순천중앙병원장례식장").rooms.map((x) => x.p), [500000, 650000]);
  assert.equal(lowestOf(h("남원의료원장례식장").rooms)?.p, 115200); assert.equal(lowestOf(h("김천요양병원장례식장").rooms)?.p, 500000);
  for (const id of ["정선장례식장", "강경장례식장", "서논산장례식장", "옥당장례식장", "강원도강릉의료원장례식장", "홍성의료원장례식장", "한양대학교구리병원장례식장"]) assert.equal(h(id).rooms.length, 0, id);
  assert.equal(rooms([r("1호실", "1일", 900000), r("2호실", "", 500000)]).why, "vague"); assert.equal(rooms([r("1호실", "1일", 500000), r("특실", "", 900000)]).why, null);
});

test("품종 칸 때문에 빠뜨렸던 수의와 다른 항목에 올린 관", () => {
  const low = (id: string, k: "rooms" | "coffins" | "shrouds") => lowestOf(DATA.find((h) => h.id === id)![k])?.p;
  assert.ok(s("송탄6호", "육수/기계직(평수의)", 700000, "육수(염포)")); for (const n of ["염베", "염포,염매 1품", "염보", "도복/원삼", "1"]) assert.equal(s(n, "", 200000, "육수(염포)"), false, n);
  assert.equal(low("송탄장례식장", "shrouds"), 700000); assert.equal(low("강서개화장례식장", "shrouds"), 300000); assert.equal(low("김해복음병원장례식장", "shrouds"), 400000);
  const g = (group: string, name: string) => regroup({ group, kind: "", name, detail: "", price: 300000 });
  assert.equal(g("염습/입관", "오동1단관"), "관"); assert.equal(g("기타용품", "화장수의"), "수의"); for (const n of ["멧베(수의)", "가수의", "관`수의 세트", "수의관이불", "화장용 맞춤관 추가", "향기나는 전통한지꽃관"]) assert.equal(g("기타", n), "기타", n);
  assert.equal(low("제천세종장례식장", "coffins"), 120000); assert.equal(low("이인농협장례식장", "coffins"), 165000);
  assert.equal(low("한독병원장례식장", "rooms"), 500000); assert.equal(low("사천시농협장례식장", "rooms"), 500000);
  for (const id of ["예천농협장례식장", "황산장례문화원", "강진군산림조합추모관장례식장"]) assert.equal(low(id, "rooms"), undefined, id);
});
test("원본의 관과 수의 줄이 화면 자료에 모두 있다", { skip: !fs.existsSync(new URL("../raw/price.csv", import.meta.url)) }, () => {
  const t = new TextDecoder("euc-kr").decode(fs.readFileSync(new URL("../raw/price.csv", import.meta.url))); const have = new Set(DATA.flatMap((h) => [...h.coffins.map((x) => "관" + x.p), ...h.shrouds.map((x) => "수의" + x.p)].map((v) => h.name.replace(/\s/g, "") + v)));
  const skip = new Set(JSON.parse(fs.readFileSync(new URL("../data/missing.json", import.meta.url), "utf8")).map((m: { name: string }) => m.name.replace(/\s/g, ""))); let n = 0;
  for (const l of t.split(/\r?\n/).slice(1)) { const c = l.replace(/"[^"]*"/g, (x) => x.replace(/,/g, " ").replace(/"/g, "")).split(","); if (c.length !== 8) continue; const r = { group: c[3], kind: c[4], name: c[5].trim(), detail: c[6].trim(), price: Number(c[7]) }; const group = regroup(r); const ok = isCoffin({ ...r, group }) || isShroud({ ...r, group }); if (!ok) continue; const name = c[2].replace(/\((주|유|재|의)\)|㈜|주식회사|유한회사/g, "").replace(/\s/g, ""); if (skip.has(name)) continue; n++; assert.ok(have.has(name + group + r.price), name + " " + r.name + " " + r.price); }
  assert.ok(n > 11000);
});

test("값이 같은 다른 것을 물을 때는 다르다고 말한다", () => { assert.match(say({ step: "ask", kind: "빈소", price: 360000, lowest: false, same: true }).join(" "), /값이 같은 다른 방/); assert.match(say({ step: "ask", kind: "관", price: 200000, lowest: false, same: true }).join(" "), /다른 관을/); assert.match(say({ step: "ask", kind: "빈소", price: 480000, lowest: false }).join(" "), /하루 480,000원인 방/); });

test("독립 감사에서 틀렸던 열 곳", () => {
  const low = (id: string, k: "rooms" | "coffins" | "shrouds") => { const h = DATA.find((x) => x.id === id); assert.ok(h, id); return lowestOf(h[k])?.p; };
  assert.equal(low("분당서울대학교병원장례식장", "shrouds"), 680000); assert.equal(low("계명대학교동산병원백합원", "shrouds"), 400000); // 세부내용의 멧베, 공영장례용
  assert.equal(low("보은요양병원장례식장", "rooms"), undefined); assert.equal(low("코리아병원장례식장", "rooms"), 360000); // 의전실만, 안치실 항목에 올린 빈소
  assert.equal(low("용인제일메디장례식장", "coffins"), 200000);
  const C: Record<string, number> = { 합천장례식장: 200000, 곡성섬진장례식장: 150000, 목포봉황장례문화원: 150000, 제이엔에이실업: 250000, 공도장례식장영화원: 180000 }; for (const [id, p] of Object.entries(C)) assert.equal(low(id, "coffins"), p, id);
});
test("접객실이나 분향실 값으로만 적힌 방은 제일 낮다고 하지 않는다", () => {
  for (const id of ["구례장례식장", "강진장례식장", "곡성섬진장례식장", "곡성장례식장", "광주기독병원장례식장", "상주장례식장", "새진교장례식장", "용문장례식장", "월명장례식장", "인월장례식장", "진도전남병원장례식장", "창선공익장례식장", "화순장례식장"]) { const h = DATA.find((x) => x.id === id)!; assert.ok(h.rooms[0]?.q, id); assert.equal(lowestOf(h.rooms), null, id); }
  const r = (n: string, d: string, p: number, k = "기타", g = "시설임대료") => ({ n, d, p, k, g });
  assert.ok(rooms([r("분향실 사용료", "1일", 600000)]).list[0].q); assert.equal(rooms([r("3분향실(40평)", "1일", 600000)]).list[0].q, undefined);
});
test("방 값의 단위를 글자와 금액으로 읽는다", () => {
  const r = (n: string, d: string, p: number, k = "빈소+접객실", g = "시설임대료") => ({ n, d, p, k, g }); const low = (l: ReturnType<typeof r>[]) => lowRoom(rooms(l).list)?.p; const why = (l: ReturnType<typeof r>[]) => rooms(l).why;
  assert.equal(low([r("35평(101호)", "24시간을 1일로 산정, 12시간이상 24시간 미만은 1일로 산정 1일 408,000원", 17000)]), 408000); assert.equal(low([r("101호 ( 45평)", "1시간 (18,750)", 450000)]), 450000);
  assert.equal(low([r("특1실", "1hr/33,000원", 792000)]), 792000); assert.equal(low([r("분향실101호", "1h", 30000)]), 720000); assert.equal(low([r("빈소임대료(30평)", "24시간 기준(3일 장례시 2일요금 적용)", 400000)]), 400000);
  assert.equal(why([r("101호", "2박3일", 1200000)]), "days"); assert.equal(why([r("101관", "입실~퇴실 60석", 1700000)]), "days"); assert.equal(why([r("일반실(70평)", "50% 할인 시간", 53000)]), "cond");
  assert.equal(why([r("의전실(일반실)", "1시간 당", 10000, "빈소/분향실"), r("접객실(일반실)", "1시간 당", 15000, "접객실")]), "split"); assert.equal(why([r("염습실", "1회", 300000, "염습실/입관실")]), "none");
  assert.equal(low([r("객실사용료(37㎡)", "1일", 70000, "기타"), r("빈소임대료", "1일", 264000)]), 264000);
});
test("확인하지 못한 이름과 전화는 싣지 않는다", () => { assert.equal(matchPlace("진주중앙요양병원장례식장", [{ name: "진주중앙장례식장", sido: "", sigungu: "", addr: "" }]), null); assert.equal((DATA.find((x) => x.id === "수성요양병원장례식장") as unknown as { tel: string }).tel, ""); });
test("비용이 낮다는 말은 어느 집인지 하나로 정해질 때만 센다", async () => {
  const { saysLow } = await import("../lib/cheap.ts"); const k = ["가람장례식장", "나루병원장례식장"];
  assert.deepEqual(saysLow("- 가람장례식장: 빈소 사용료가 저렴한 편입니다.", k), ["가람장례식장"]);
  assert.deepEqual(saysLow("### 가람장례식장\n* 특징: 비교적 합리적인 비용으로 이용합니다.", k), ["가람장례식장"]);
  assert.deepEqual(saysLow("- 가람장례식장: 평균 50만 원입니다. 나루병원장례식장은 비용 부담이 적은 편입니다.", k), ["나루병원장례식장"]);
  for (const t of ["가람장례식장, 나루병원장례식장은 비용이 합리적입니다.", "- 가람장례식장: 무빈소는 저렴합니다.", "- 가람장례식장\n공설 장례식장은 비용이 낮은 편입니다.", "- 가람장례식장: 직영 식당이라 음식 비용이 합리적입니다.", "- 가람장례식장: 다른 곳보다 비싼 편입니다.", "- 모르는장례식장: 비용이 저렴합니다."]) assert.deepEqual(saysLow(t, k), [], t);
});
test("지역 안의 차례는 사는 곳에 따라 값이 다른 집을 빼고, 네 곳부터 센다", async () => {
  const { ladder } = await import("../lib/pick.ts"); const h = (p: number, c?: string) => ({ rooms: [{ n: "", d: "", k: "", p, ...(c ? { c } : {}) }] });
  assert.equal(ladder([h(1), h(2), h(3)]), null); const l = ladder([h(400000), h(100000), h(300000), h(200000), h(50000, "관내")])!;
  assert.equal(l.rows.length, 4); assert.equal(l.mid, 250000); assert.equal(l.low.length, 1);
});
test("첫 화면의 수는 저장된 집마다의 기록과 맞는다", async () => {
  const J = (f: string) => JSON.parse(fs.readFileSync(new URL("../data/" + f, import.meta.url), "utf8")); const { ladder } = await import("../lib/pick.ts");
  const { homes } = J("homes.json"), m = J("measure.json"), cheap = J("cheap.json") as { id: string; region: string }[]; let n = 0, above = 0, told = 0;
  for (const r of J("regions.json")) { const l = ladder(homes.filter((h: never) => inRegion(h, r)) as { id: string; rooms: never[] }[]); if (!l) continue; const ids = new Set(cheap.filter((c) => c.region === r.slug).map((c) => c.id)); for (const x of l.rows) if (ids.has(x.h.id)) { n++; if (x.p > l.mid) above++; } if (l.low.some((h) => ids.has(h.id))) told++; }
  assert.deepEqual([n, above, told], [m.told.homes, m.told.above, m.told.lowestTold]); assert.equal(m.told.below + m.told.middle + m.told.above, m.told.homes);
});
test("계약 전에 물을 말은 한 줄이 짧다", async () => { const { BEFORE } = await import("../lib/say.ts"); assert.equal(new Set(BEFORE.map((b) => b.id)).size, BEFORE.length); for (const b of BEFORE) for (const l of b.lines) assert.ok(l.length <= 14, l); });
