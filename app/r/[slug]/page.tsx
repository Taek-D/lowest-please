import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Keep, { KeptBar } from "../../ui/Keep";
import NoAnswer from "../../ui/NoAnswer";
import { cheapOf, homesIn, matchHome, PRICE_DATE, regionBySlug, saidOf, type Home } from "../../../lib/homes";
import { entityUrl, regionAnswers, regionQuestion } from "../../../lib/genrank";
import { ladder, lowestOf } from "../../../lib/pick";
import { day } from "../../../lib/site";
import { won } from "../../../lib/say";
export const revalidate = 1800; // 답은 lib/genrank.ts에서 이틀 저장하므로 화면을 자주 다시 만들어도 요청이 늘지 않는다
export const generateStaticParams = () => [];
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = regionBySlug((await params).slug); if (!r) return { title: "찾지 못한 지역", robots: { index: false } };
  return { title: `${r.short} 장례식장 빈소, 관, 수의 값`, description: `AI 답에 나온 ${r.short} 장례식장과, 그 집이 나라에 등록한 제일 낮은 방, 관, 수의 값.`, alternates: { canonical: `/r/${r.slug}` } };
}
export default async function Region({ params }: P) {
  const r = regionBySlug((await params).slug); if (!r) notFound();
  const pool = homesIn(r); const a = await regionAnswers(r.slug); const seen = new Map<string, { h: Home; slug: string; now: number; n4: number; t4: number }>(); const lost: string[] = [];
  if (a.ok) for (const n of a.data.names) { const h = matchHome(n.name, r); if (h) { if (!seen.has(h.id)) seen.set(h.id, { h, slug: n.slug, now: n.now, n4: n.n4, t4: n.t4 }); } else if (n.n4 >= 2) lost.push(n.name); }
  const live = a.ok ? a.data.said : [], cheapLive = a.ok ? a.data.cheap : []; const steps = ladder(pool); const rows = [...pool].map((h) => ({ h, slug: seen.get(h.id)?.slug, m: seen.get(h.id), cheap: cheapOf(h.id, cheapLive).length, s: saidOf(h.id, live)[0], room: lowestOf(h.rooms) }));
  const order = [...seen.keys()]; const first = rows.filter((x) => x.s || x.slug).sort((x, y) => (order.indexOf(x.h.id) + 1 || 999) - (order.indexOf(y.h.id) + 1 || 999)); const rest = rows.filter((x) => !x.s && !x.slug).sort((x, y) => x.h.name.localeCompare(y.h.name, "ko"));
  const p = (l: Home["coffins"]) => { const x = lowestOf(l); return x ? won(x.p) + "부터" : l.length ? "직원에게 확인" : "자료에서 찾지 못함"; };
  const Row = ({ h, slug, m, cheap, room }: (typeof rows)[number]) => <tr><td><a href={`/h/${encodeURIComponent(h.id)}`}>{h.name}</a><br /><span className="small">관 {p(h.coffins)}, 수의 {p(h.shrouds)}.</span>{(m || cheap > 0) && <><br /><span className="small">{m && a.ok && (m.now ? `이번 주 AI 답 ${a.data.answers}편 중 ${m.now}편에 나옴. ` : "이번 주가 아니라 앞선 주 답에 나옴. ")}{cheap > 0 && `비용이 낮다고 한 답 ${cheap}편. `}<a href={regionQuestion(r.slug)}>GenRank.com 질문</a>{slug && <> · <a href={entityUrl(slug)}>이 집</a></>}</span></>}</td><td className="r num">{room ? won(room.p) : "확인 필요"}<Keep id={h.id} name={h.name} small /></td></tr>;
  const Head = () => <thead><tr><th>장례식장</th><th className="r">제일 낮은 방, 하루</th></tr></thead>;
  return (<main className="table"><div className="far"><div className="staff"><p className="say turn auto"><span>아직 정하지 않았습니다.</span><span>가격표를 먼저</span><span>볼 수 있을까요?</span></p></div><p className="staffbar"><span>직원에게 보이는 쪽입니다</span></p></div>
    <div className="mine" id="mine"><h1 className="who">{r.short} 장례식장</h1>
      {!a.ok && <NoAnswer why={a.why} href={`/r/${r.slug}`} />}
      {steps && <section className="heard" aria-label="이 지역에서 제일 낮은 방"><dl><div className="now"><dt>{r.short}에서 제일 낮은 방, 하루{steps.low.slice(0, 3).map((h) => <small key={h.id}><a href={`/h/${encodeURIComponent(h.id)}`}>{h.name}</a></small>)}</dt><dd className="num">{won(steps.rows[0].p)}</dd></div><div><dt>값을 읽은 {steps.rows.length}곳의 가운데 값</dt><dd className="num">{won(steps.mid)}</dd></div></dl>
        {a.ok && steps.low.slice(0, 2).map((h) => { const m = seen.get(h.id), c = cheapOf(h.id, cheapLive).length; return <p className="small" key={h.id}>{steps.low.length > 1 && `${h.name}: `}{m ? `최근 4주 AI 답 ${m.t4}편 가운데 ${m.n4}편에 이름이 나왔고, ` : "최근 4주 AI 답에 이름이 나오지 않았고, "}{c ? `비용이 낮다고 한 답은 ${c}편입니다.` : "비용이 낮다고 한 답은 찾지 못했습니다."} <a href={regionQuestion(r.slug)}>GenRank.com 원문</a></p>; })}</section>}
      <p className="lead">{first.length ? `AI에게 이 지역 장례식장을 물었을 때 답에 나온 ${first.length}곳을 먼저 놓고, 집마다 등록된 제일 낮은 값을 적었습니다.` : "AI 답과 이어진 장례식장이 없어 등록된 곳을 이름 차례로 놓았습니다."} 두세 곳을 담으면 나란히 견줄 수 있습니다.</p>
      <p className="src">{a.ok ? `${day(a.data.week)} 주 답 ${a.data.answers}편과 앞선 세 주의 답입니다.` : "이번 주 답 대신 앞서 세어 둔 것만 보입니다."} <a href={regionQuestion(r.slug)}>GenRank.com에서 답 보기</a></p>
      {!rows.length && <p className="miss">이 지역에 등록된 가격표를 자료에서 찾지 못했습니다. <a href="/">이름으로 찾기</a></p>}
      {first.length > 0 && <table className="pair"><Head /><tbody>{first.map((x) => <Row key={x.h.id} {...x} />)}</tbody></table>}
      <p className="src">AI 답에 자주 나온 차례로 놓았습니다. 좋고 나쁨의 순위가 아닙니다. 확인 필요는 하루 값인지, 방 전체 값인지 분명하지 않거나 자료에서 찾지 못한 곳입니다. 사는 곳에 따라 값이 다른 공설은 누구나 쓰는 값을 적었습니다. 가격표는 {PRICE_DATE} 기준입니다.</p>
      {lost.length > 0 && <p className="src">AI 답에 나왔지만 가격표와 잇지 못한 이름: {lost.join(", ")}</p>}
      {rest.length > 0 && <><h2 className="h2">{first.length ? `AI 답에서 찾지 못한 곳 ${rest.length}곳` : `등록된 곳 ${rest.length}곳`}</h2><table className="pair"><Head /><tbody>{rest.map((x) => <Row key={x.h.id} {...x} />)}</tbody></table></>}
    </div><KeptBar /></main>);
}