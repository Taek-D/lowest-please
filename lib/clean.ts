// 정부 가격표에서 관과 수의만 남긴다. 횡대, 아기 관, 멧베 같은 것이 "제일 낮은 값"으로 잡히면 안 된다.
export type Row = { group: string; kind: string; name: string; detail: string; price: number };

const CHILD = /애기|애\s*수의|애관|아기|아이관|아동|소아|유아|어린이|신생아|태아|소형|아이(?!\s*[테텍])|애자|조관|[두세네석넉]\s*자(?![가-힣])|다섯\s*자|(?<![\d.])[1-5]\s*자(?![가-힣]*\s*(?:수|명))|\d자\s*\d자/;
const NOT_COFFIN = /[횡휭]\s*대|개판|꽃|공영|육수|혼방|낙면|칠성판|짝지|목함|위패|석관|이불|상여|명정|보공|덮개|천금|지금|지관|유골|매트|운구|관보|결관|상복|치마|추가|대여|개장|이장|특관\s*시|염습|입관료|[멧맷]\s*[베배]|수의/;
const NOT_SHROUD = /[멧맷]\s*[베배]|공영|명정|노리개|복건|대렴포|하의$|상의$|염[베포매]|염장|매장\s*[베포]|장포|꼬깔|고깔|매끼|[\d한반두]\s*필|장메|명목|수세|완장|도포|원삼|도복|가수의|이불|천금|지금|매트|버선|습신|상복(?!공원)|두루마기만|추가|대여|개장|이장|소품|굴건|관류|횡대|오동/;

/** 길이가 165cm보다 짧게 적힌 관은 어른 관이 아닐 수 있어 뺀다. */
function tooShort(t: string) { const m = t.match(/(?<![\d.])(\d{3,4})\s*[*×xX]/); if (!m) return false; const n = Number(m[1]); const cm = n >= 1000 ? n / 10 : n; return cm >= 60 && cm < 165; }
export function isCoffin(r: Row) {
  const t = r.name + " " + r.detail;
  return r.group === "관" && r.kind !== "아동" && !CHILD.test(t) && !NOT_COFFIN.test(t) && !tooShort(t) && !/치마저고리|칠성판/.test(r.kind) && !/장애인|수급자\/|유공자/.test(t) && r.price >= 60000 && r.price < 100000000;
}
export function isShroud(r: Row) {
  const t = (r.name + " " + r.detail).replace(/\(?\s*[멧맷]\s*[베배]\s*(포함|일체|세트)\s*\)?/g, "");
  // 공영장례용은 누구나 사는 물건인지 적혀 있지 않고, 이름이 수의가 아닌데 설명이 멧베인 줄은 부속품이다.
  if (/공영/.test(t) || /[멧맷메]\s*[베배]/.test(r.detail.replace(/\(?[^()]*[멧맷]\s*[베배]\s*(포함|일체|세트)\s*\)?/g, ""))) return false;
  if (r.group !== "수의" || r.kind === "아동" || CHILD.test(t) || r.price < 60000 || r.price >= 100000000) return false;
  // 품종 "육수(염포)"는 육수라는 천으로 지은 수의와 염포가 섞인 칸이다. 이름으로만 가른다.
  if (/관|염포\(보\)|오동|소나무|빈소|굴건/.test(r.kind) && !/수의/.test(r.name)) return false;
  if (r.kind === "육수(염포)" && /염보|원단|^\d*$/.test(r.name)) return false;
  const name = r.name.replace(/\(?\s*[멧맷]\s*[베배]\s*(포함|일체|세트)\s*\)?/g, "").replace(/육수\s*\(염포\)\s*(?=수의)/g, "");
  return !NOT_SHROUD.test(name) && !/수의용\s*[멧맷]|^[멧맷]|매장\s*[베포]|[\d한반두]\s*필(?![가-힣])/.test(t);
}
/** 다른 항목에 잘못 올린 관과 수의를 제자리로 옮긴다. 이름, 설명, 품종으로 분명한 것만 옮긴다. */
const STAY = /^(시설임대료|안치실이용료|조화|상주용품|유골함|운구|영정|식사|음료|주류|제사|제단|도우미|주차|청소|장례식장-시설이용료)/;
const PARTS = /칠성판|횡대|보공|탈지면|안치대|관포|결관|수시|수세|명정|염포|염보|꽃신|천금|제단|헌화/;
export function regroup(r: Row): string {
  const n = r.name.replace(/\s+/g, " ").trim(); if (r.group === "관" && n !== "육수" && !/수의/.test(n)) return "관"; if (r.group === "수의" || STAY.test(r.group)) return r.group;
  if (/세트|추가|이불|이블|[멧맷]\s*[베배]|가수의|꽃|관\s*보|횡대|대여|분향|빈소|회관|관리|맞춤|염습|염베|입관료|임관|운구|참관|충관|압관|결관|지관|석관|왕관|관\s*줄|관장식|비용|실비|천금|지금/.test(n)) return r.group;
  if (/수의(?!용)/.test(n) || (r.group === "관" && n === "육수") || /^\d+호 전삼베/.test(n) || (r.group === "입관용품" && /^(대마|저마|삼베|명주|인견|면)$/.test(r.kind) && /[가-힣] ?\d+호$/.test(n))) return "수의";
  if (PARTS.test(r.kind)) return r.group;
  const rest = n.replace(/^관/, "") + " " + r.detail + " " + r.kind;
  if (/(오동|솔송|향나무|향|소나무|화장|망자)[^관]*관(?![가-힣])/.test(n)) return "관";
  if (/^관(?=$|[\s.,(\d]|오동|향|홍송|솔송|소나무)/.test(n) && /오동|향|송|소나무|\d\s*T?\s*(치|단|특|보통|일반|대)|[특상중하](\s|$)|보통/.test(rest)) return "관";
  if (/^\d(\.\d)? ?관$/.test(n)) return "관";
  if (!/^기타용품/.test(r.group) && /^([012][.,]?\d? ?)?(오동|솔송|향나무)/.test(n) && /\d|단|특|일반|통판|명품/.test(n + " " + r.detail.replace(/1회/, ""))) return "관";
  return r.group;
}
/** 관 판자 두께(치). 이름이나 설명에 0.6, 1.0, 1.5처럼 적힌 것만 읽는다. */
export function thickness(r: { name: string; detail: string }): number | null {
  const pick = (t: string) => { const m = t.match(/(?<![\d.*×x])(0\.[5-9]|1\.\d|2\.[0-5])(?!\d)\s*(?:치|부|푼|관|일반|특|보통|오동|\(|\s|$|\/|단)/); return m ? Number(m[1]) : null; };
  const byName = pick(r.name) ?? pick(r.detail.replace(/\d+(\.\d+)?\s*[*×xX]\s*[\d.*×xX\s/]+/g, " "));
  if (byName) return byName;
  const w = (r.name + " " + r.detail).match(/(?<!\d)([12])\s*치\s*(5\s*부)?/);
  return w ? Number(w[1]) + (w[2] ? 0.5 : 0) : null;
}


