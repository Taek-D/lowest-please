import type { Metadata } from "next";
import Compare from "../ui/Compare";
import { homeById, PRICE_DATE } from "../../lib/homes";
import { lowestOf } from "../../lib/pick";
type P = { searchParams: Promise<{ h?: string | string[] }> };
const read = async (p: P["searchParams"]) => { const h = (await p).h; return [...new Set(Array.isArray(h) ? h : h ? [h] : [])].slice(0, 3).map((x) => homeById(x.normalize("NFC"))).filter((x) => !!x); };
export async function generateMetadata({ searchParams }: P): Promise<Metadata> {
  const l = await read(searchParams); const names = l.map((h) => h.name).join(", ");
  return { title: l.length ? `${names} 견주기` : "담아 둔 장례식장 견주기", description: l.length ? `${names}이 나라에 등록한 제일 낮은 빈소, 관, 수의 값을 나란히 놓았습니다.` : "두세 곳을 담아 제일 낮은 빈소, 관, 수의 값을 나란히 보고 가족에게 보냅니다.", alternates: { canonical: "/compare" }, robots: l.length ? { index: false } : undefined };
}
export default async function Page({ searchParams }: P) {
  const l = await read(searchParams);
  const homes = l.map((h) => { const x = { 빈소: lowestOf(h.rooms), 관: lowestOf(h.coffins), 수의: lowestOf(h.shrouds) }; return { id: h.id, name: h.name, where: `${h.sido} ${h.sigungu}`, tel: h.tel, low: x }; });
  return (<main className="table"><div className="far"><div className="staff"><p className="say turn auto"><span>다른 곳과 견주는 중입니다.</span><span>오늘 비어 있는</span><span>제일 낮은 방이</span><span>얼마인가요?</span></p></div><p className="staffbar"><span>직원에게 보이는 쪽입니다</span></p></div>
    <div className="mine" id="mine"><Compare homes={homes} date={PRICE_DATE} /></div></main>);
}