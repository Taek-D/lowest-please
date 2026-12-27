import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Desk from "../../ui/Desk";
import Keep from "../../ui/Keep";
import NoAnswer from "../../ui/NoAnswer";
import { cheapOf, E_SKY, homeById, matchHome, PRICE_DATE, regionsOf, saidOf, standing, type Home } from "../../../lib/homes";
import { entityUrl, questionUrl, regionAnswers, regionQuestion } from "../../../lib/genrank";
import { lowestOf } from "../../../lib/pick";
import { day } from "../../../lib/site";
import { won } from "../../../lib/say";

export const revalidate = 1800; // 답은 lib/genrank.ts에서 이틀 저장하므로 화면을 자주 다시 만들어도 요청이 늘지 않는다
export const generateStaticParams = () => [];
type P = { params: Promise<{ id: string }> };
const get = async (p: P["params"]) => homeById(decodeURIComponent((await p).id).normalize("NFC"));
const low = (l: Home["coffins"]) => { const x = lowestOf(l); return x ? won(x.p) : "확인 필요"; };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = await get(params); if (!h) return { title: "찾지 못한 장례식장", robots: { index: false } };
  const r = lowestOf(h.rooms), c = lowestOf(h.coffins), s = lowestOf(h.shrouds);
  const a = [r && `제일 낮은 빈소 하루 ${won(r.p)}`, c && `관 ${won(c.p)}`, s && `수의 ${won(s.p)}`].filter(Boolean).join(", ");
  return { title: `${h.name} 빈소, 관, 수의 값`, description: `${h.sigungu} ${h.name}이 나라에 등록한 가격표(${PRICE_DATE}).${a ? ` ${a}.` : ""}`, alternates: { canonical: `/h/${encodeURIComponent(h.id)}` } };
}
export default async function Page({ params }: P) {
  const h = await get(params); if (!h) notFound();
  const region = regionsOf(h)[0]; const a = region ? await regionAnswers(region.slug) : null;
  const said = saidOf(h.id, a?.ok ? a.data.said : []); const at = standing(h), cheap = cheapOf(h.id, a?.ok ? a.data.cheap : []);
  const me = a?.ok && region ? a.data.names.find((n) => matchHome(n.name, region)?.id === h.id) : undefined;
  const head = <><h1 className="who">{h.name}</h1><p className="meta small">{h.addr}{h.tel && <><br /><a href={"tel:" + h.tel.replace(/[^\d]/g, "")}>{h.tel}</a></>}</p>
    <ul className="where">
      {region && a?.ok && <li>AI에게 {region.short} 장례식장을 물은 {day(a.data.week)} 주 답 {a.data.answers}편 가운데 <b>{me?.now ?? 0}편</b>에 나왔습니다. <a href={regionQuestion(region.slug)}>GenRank.com에서 이 질문 보기</a></li>}
      {region && a?.ok === false && <li><NoAnswer why={a.why} href={`/h/${encodeURIComponent(h.id)}`} /></li>}
      {at && <li>제일 낮은 방끼리 견주면 {at.region.short}에서 값을 읽은 {at.of}곳 가운데 <b>{at.rank}번째</b>로 낮습니다. <a href={`/r/${at.region.slug}`}>{at.region.short} 전체</a></li>}
      {cheap.length > 0 && <li>비용이 낮다고 한 AI 답이 있습니다({cheap.slice(0, 2).map((c) => `${c.ai} ${day(c.week)} 주`).join(", ")}{cheap.length > 2 && ` 등 ${cheap.length}편`}). <a href={regionQuestion(cheap[0].region)}>GenRank.com 원문</a></li>}
    </ul><Keep id={h.id} name={h.name} /></>;
  return <Desk id={h.id} name={h.name} tel={h.tel} rooms={h.rooms} why={h.why} coffins={h.coffins} shrouds={h.shrouds} priceDate={PRICE_DATE} head={head} rest={<><Answers h={h} region={region} a={a} said={said} /><Others h={h} /></>} />;
}
function Answers({ h, region, a, said }: { h: Home; said: ReturnType<typeof saidOf>; region?: ReturnType<typeof regionsOf>[number]; a: Awaited<ReturnType<typeof regionAnswers>> | null }) {
  if (!region || !a) return <section><h2 className="h2">AI 답</h2><p>GenRank.com이 이 지역 장례식장 질문을 아직 재지 않습니다. 가격표는 그대로 쓸 수 있습니다.</p></section>;
  if (!a.ok) return <section><h2 className="h2">AI 답</h2><p>이번 주 답은 아직 받지 못했습니다. <a href={regionQuestion(region.slug)}>GenRank.com에서 직접 보기</a></p><Heard said={said} /></section>;
  const d = a.data; const me = d.names.find((n) => matchHome(n.name, region)?.id === h.id);
  const near = [...new Map(d.names.map((n) => [matchHome(n.name, region), n] as const).filter(([m]) => m && m.id !== h.id).map(([m, n]) => [m!.id, { m: m!, n }])).values()].slice(0, 5);
  return (<section><h2 className="h2">AI 답에 나온 이 지역 장례식장</h2>
    <p>{day(d.week)} 주에 AI에게 “{d.text}”라고 물어 받은 답은 {d.answers}편입니다. {me ? <>그중 {me.now}편에 <a href={entityUrl(me.slug)}>이곳</a>이 나왔습니다.</> : <>이곳이 나온 답은 찾지 못했습니다.</>}</p>
    <Heard said={said} />
    {near.length > 0 && <><table className="pair"><thead><tr><th>같은 답에 나온 곳</th><th className="r">제일 낮은 방, 하루</th></tr></thead><tbody>{near.map(({ m, n }) => <tr key={m.id}><td><a href={`/h/${encodeURIComponent(m.id)}`}>{m.name}</a><br /><a className="small" href={entityUrl(n.slug)}>GenRank.com</a></td><td className="r num">{low(m.rooms)}</td></tr>)}</tbody></table>
      <p className="src">AI 답에 자주 나온 차례이고, 좋고 나쁨의 순위가 아닙니다. <a href={`/r/${region.slug}`}>{region.short} 전체</a> · <a href={questionUrl(d.slug)}>GenRank.com에서 답 보기</a></p></>}
  </section>);
}
/** 보조 정보. 무엇을 나눈 평균인지 답에 없으므로 가격표와 견주지 않고, 말한 AI의 이름을 그대로 적는다. */
function Heard({ said }: { said: ReturnType<typeof saidOf> }) {
  const s = said[0]; if (!s) return null;
  return (<p className="small">{s.ai}는 {day(s.week)} 주 답에서 이 집 빈소 평균을 <span className="num">{s.about ? "약 " : ""}{won(s.won)}</span>이라고 했습니다. 어느 방을 언제 값으로 나눈 평균인지는 답에 없습니다. 가격표와 날짜가 다를 수 있어 직원에게 보일 문장에는 넣지 않았습니다. <a href={regionQuestion(s.region)}>GenRank.com에서 답 보기</a></p>);
}
function Others({ h }: { h: Home }) {
  return (<><h2 className="h2">법에 적힌 것</h2>
    <p>장례식장은 품목마다 값을 적은 가격표를 보이는 곳에 붙이고 나라에 등록해야 합니다. 붙인 값 말고 다른 돈을 받거나 장례용품을 사라고 강요할 수 없습니다.</p>
    <p className="src"><a href="https://www.law.go.kr/법령/장사등에관한법률/제29조">장사 등에 관한 법률 제29조 제4항, 제5항</a></p>
    {h.other.length > 0 && <details><summary>등록된 빈소, 안치, 입관 값 그대로 보기</summary><table><tbody>{h.other.map((o, i) => <tr key={i}><td>{o.n}{o.d && <><br /><span className="small">{o.d}</span></>}</td><td className="r num">{won(o.p)}</td></tr>)}</tbody></table></details>}
    <p className="src">가격표는 보건복지부가 {PRICE_DATE} 기준으로 공개한 <a href="https://www.data.go.kr/data/15178660/fileData.do">장례식장 가격정보</a>입니다. 그 뒤에 바뀐 값은 <a href={E_SKY}>e하늘</a>이나 상담실에 붙은 가격표에서 볼 수 있습니다. 음식, 제단 꽃, 차량 값은 여기에 없습니다.</p></>);
}