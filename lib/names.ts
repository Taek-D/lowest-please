// GenRank.com의 이름과 정부 자료의 이름을 맞춘다. 지역이 같고 하나로 좁혀질 때만 맞은 것으로 본다.
import { ALIAS } from "./alias.ts";
export type Place = { name: string; sido: string; sigungu: string; addr: string };
export type Region = { slug: string; name: string; short: string; parent: string | null; level: string };

export function norm(s: string) {
  return s
    .replace(/\([^)]*\)/g, "")
    .replace(/주식회사|㈜|의료법인|재단법인|학교법인|사회복지법인|의료재단/g, "")
    .replace(/[\s·.\-_,]/g, "")
    .replace(/대학교/g, "대")
    .replace(/전문장례식장|장례식장|장례문화원|장례문화센터|장례예식장|장례타운|장례센터|장례원/g, "")
    .toLowerCase();
}
export function inRegion(p: Place, r: Region) {
  if (r.level === "sido") return p.sido === r.name;
  if (r.parent && p.sido !== r.parent) return false;
  const parts = r.name.split(" ");
  return p.sigungu.startsWith(parts[0]) && (parts.length === 1 || p.addr.includes(parts.at(-1)!));
}
// 다른 집일 수 있는 짝, 장소가 아닌 이름은 맞추지 않는다.
const NEVER = /^(울산엘리야병원북울산국화원|목포성심요양병원|진주중앙요양병원)/;
const tight = (s: string) => s.replace(/\([^)]*\)|[\s·.\-_,]/g, "").toLowerCase();
const alias = new Map(ALIAS.map(([a, b]) => [tight(a) || a, b.replace(/\s/g, "")]));
export function matchPlace<T extends Place>(name: string, pool: T[]): T | null {
  const to = alias.get(tight(name)); if (to) { const h = pool.filter((p) => p.name.replace(/\s/g, "") === to); if (h.length) return h.length === 1 ? h[0] : null; }
  const k = norm(name);
  if (k.length < 2 || NEVER.test(k) || !/장례|병원|의료원|공원|승화원|국화원|쉴낙원/.test(name)) return null;
  // "목포장례식장"과 "목포장례문화원"처럼 앞말이 짧으면 다른 집일 수 있어 뒷말까지 같아야 한다.
  const bare = (s: string) => s.replace(/\([^)]*\)|주식회사|㈜|[\s·.\-_,]/g, "");
  const same = pool.filter((p) => norm(p.name) === k && (k.length >= 4 || bare(p.name) === bare(name)));
  if (same.length) return same.length === 1 ? same[0] : null;
  const near = pool.filter((p) => { const a = norm(p.name); const s = a.length < k.length ? a : k; return s.length >= 4 && (a.includes(k) || k.includes(a)); });
  return near.length === 1 ? near[0] : null;
}


