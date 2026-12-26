import "server-only";
import raw from "../data/homes.json";
import regionsRaw from "../data/regions.json";
import missingRaw from "../data/missing.json";
import saidRaw from "../data/said.json";
import { ALIAS } from "./alias";
import { inRegion, matchPlace, norm, type Region } from "./names";
import type { Item } from "./pick";
import { tidySaid, type Said } from "./said";

export type { Item };
export type Home = { id: string; name: string; sido: string; sigungu: string; addr: string; tel: string; rooms: Item[]; /** 제일 낮은 방을 말하지 못하는 까닭 */ why?: string; coffins: Item[]; shrouds: Item[]; other: { g: string; n: string; d: string; p: number }[] };
export type Missing = { name: string; why: "same" | "place" | "none"; where: string[] };
export const PRICE_DATE = raw.priceDate;
export const HOMES = raw.homes as Home[];
export const REGIONS = regionsRaw as Region[];
export const MISSING = missingRaw as Missing[];
export const E_SKY = "https://www.15774129.go.kr/portal/esky/fnlfac/fac_list.do?menuId=M0001000100000000";
const byId = new Map(HOMES.map((h) => [h.id, h]));
const stored = new Map<string, Said[]>(); for (const s of saidRaw as Said[]) (stored.get(s.id) ?? stored.set(s.id, []).get(s.id)!).push(s);

export const homeById = (id: string) => byId.get(id) ?? null;
export const regionBySlug = (s: string) => REGIONS.find((r) => r.slug === s) ?? null;
export const homesIn = (r: Region) => HOMES.filter((h) => inRegion(h, r));
/** 좁은 지역(구, 시)을 먼저 돌려준다. */
export const regionsOf = (h: Home) => REGIONS.filter((r) => inRegion(h, r)).sort((a, b) => Number(a.level === "sido") - Number(b.level === "sido"));
export const matchHome = (name: string, r: Region) => matchPlace(name, homesIn(r));
/** 방금 받은 답의 값에, 앞서 센 세 주의 값을 이어 붙인다. */
export const saidOf = (id: string, live: Said[] = []) => tidySaid([...live.filter((s) => s.id === id), ...(stored.get(id) ?? [])]);

const flat = (s: string) => s.replace(/[\s()]/g, "").toLowerCase();
const nick = ALIAS.map(([a, b]) => [flat(a), flat(b)] as const);
export function findHomes(q: string, limit = 8) {
  const k = flat(q); if (!k) return [];
  const n = norm(q); const via = new Set(k.length >= 2 ? nick.filter(([a]) => a.includes(k)).map(([, b]) => b) : []);
  const score = (h: Home) => { const a = flat(h.name); if (a === k) return 0; if (a.startsWith(k)) return 1; if (via.has(a)) return 1.5; if (a.includes(k)) return 2; if (n.length >= 2 && norm(h.name).includes(n)) return 3; if (flat(h.sigungu + h.addr).includes(k)) return 4; return 9; };
  return HOMES.map((h) => [score(h), h] as const).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, limit).map(([, h]) => h);
}
/** 가격표에 이름은 있으나 싣지 못한 집. 왜 없는지 알려 주려고 찾는다. */
export function findMissing(q: string, limit = 3) { const k = flat(q); if (k.length < 2) return []; const n = norm(q); return MISSING.filter((m) => flat(m.name).includes(k) || (n.length >= 2 && norm(m.name) === n)).slice(0, limit); }