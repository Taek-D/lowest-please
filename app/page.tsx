import m from "../data/measure.json";
import Find from "./ui/Find";
import Last from "./ui/Last";
import { cheapOf, HOMES, homeById, matchHome, PRICE_DATE, REGIONS, regionBySlug, standing } from "../lib/homes";
import { regionAnswers, regionQuestion } from "../lib/genrank";
import { lowestOf } from "../lib/pick";
import { BEFORE, say, won } from "../lib/say";
import { day } from "../lib/site";

export const revalidate = 1800; // 답은 lib/genrank.ts에서 이틀 저장한다
const t = m.told;
export default async function Home() {
  // 예로 보이는 한 집. 값은 가격표에서, 나온 편수는 GenRank.com 답에서 그때그때 셈한다.
  const h = homeById(m.example.id)!, region = regionBySlug(m.example.region)!, room = lowestOf(h.rooms)!, coffin = lowestOf(h.coffins)!, shroud = lowestOf(h.shrouds)!;
  const a = await regionAnswers(region.slug), me = a.ok ? a.data.names.find((n) => matchHome(n.name, region)?.id === h.id) : undefined;
  // 답을 받지 못하면 앞서 센 값을 쓴다. 잰 주를 함께 적으므로 묵은 값이 새 값처럼 보이지 않는다.
  const seen = a.ok ? { week: a.data.week, answers: a.data.answers, now: me?.now ?? 0 } : m.example;
  const cheap = cheapOf(h.id, a.ok ? a.data.cheap : []), at = standing(h), href = "/h/" + encodeURIComponent(h.id);
  const lines = say({ step: "ask", kind: "빈소", price: room.p, lowest: true, hour: room.h });
  return (<main className="table">
    <div className="far"><a className="staff" href={href} aria-label={"직원에게 보일 문장의 예: " + lines.join(" ")}><span className="say turn auto">{lines.map((l) => <span key={l}>{l}</span>)}</span></a>
      <p className="staffbar"><span>직원에게 보이는 쪽입니다</span><span>예: {h.name}</span></p></div>
    <div className="mine" id="mine">
      <h1 className="title">제일 낮은 걸로<br />보여 주세요</h1>
      <p className="lead">장례식장이 나라에 등록한 가격표에서 제일 낮은 빈소, 관, 수의를 찾아, 맞은편 직원에게 보일 문장으로 바꿔 드립니다.</p>
      <Find />
      <Last />
      <section className="sample" aria-label="실제 결과 하나"><h2 className="h2">이렇게 나옵니다</h2>
        <p className="who sub"><a href={href}>{h.name}</a></p>
        <dl><div><dt>제일 낮은 방, 하루</dt><dd className="num">{won(room.p)}</dd></div><div><dt>제일 낮은 관</dt><dd className="num">{won(coffin.p)}</dd></div><div><dt>제일 낮은 수의</dt><dd className="num">{won(shroud.p)}</dd></div></dl>
        <p>{day(seen.week)} 주에 AI에게 “{region.short} 장례식장 추천해 줘”라고 물은 답 {seen.answers}편 가운데 {seen.now}편에 나왔습니다. <a href={regionQuestion(region.slug)}>GenRank.com에서 이 질문 보기</a></p>
        {at && <p>{region.short}에서 하루 값을 읽은 {at.of}곳 가운데 {at.rank === 1 ? "제일 낮습니다" : `${at.rank}번째로 낮습니다`}.{cheap.length > 0 && ` 최근 네 주에 비용이 낮다고 한 답은 ${cheap.length}편입니다.`}</p>}
        <p className="src">값은 보건복지부 가격표 {PRICE_DATE} 기준입니다. 지금 값은 직원에게 물어야 합니다.</p>
        <a className="btn on" href={href}>이 집에서 문장 보여 주기</a></section>
      <h2 className="h2">아직 정하지 않았다면, 지역으로 보기</h2>
      <p>지역마다 제일 낮은 방이 있는 집과, AI 답에 나온 장례식장의 값을 적었습니다. 세 곳까지 담아 견줄 수 있습니다.</p>
      <ul className="places">{REGIONS.map((r) => <li key={r.slug}><a href={`/r/${r.slug}`}>{r.short}</a></li>)}</ul>
      <h2 className="h2">정한 뒤에는</h2>
      <ol className="then"><li>방, 관, 수의를 정할 때마다 값이 적히고 문장이 다음 것으로 넘어갑니다.</li><li>계약 전에 물을 것 {BEFORE.length}가지를 직원에게 보여 줍니다. {BEFORE.map((b) => b.label).join(", ")}입니다.</li><li>정한 값을 가족에게 보냅니다. 받은 가족은 그 주소에서 이어서 정합니다.</li><li>담아 둔 곳과 정한 값은 이 휴대폰에 남아, 다시 열면 이 화면에 나옵니다.</li></ol>
      <section className="fact" aria-label="세어 본 것">
        <h2 className="big">AI가 비용이 낮다고 한 장례식장 {t.homes}곳 가운데 {t.above}곳은, 등록된 제일 낮은 방이 그 지역의 가운데 값보다 비쌌습니다.</h2>
        <p>{t.below}곳은 더 낮았고 {t.middle}곳은 같았습니다. 거꾸로 {t.regions}개 지역에서 방값이 제일 낮은 집을 찾아보니, 비용이 낮다고 한 답이 있는 지역은 {t.lowestTold}곳이었습니다. 나머지 {t.regions - t.lowestTold}곳에서는 그런 답을 찾지 못했습니다. AI 답만 보고 고르기 전에 가격표를 한 번 더 볼 까닭입니다.</p>
        <p>관이나 수의 값까지 적은 답은 {m.answers.toLocaleString("ko-KR")}편 가운데 {m.priced}편이었습니다. 추천을 물은 답이니 이상한 일은 아닙니다. 그 값은 {HOMES.length}곳이 등록한 가격표에서 가져왔습니다.</p>
        <p className="src">{day(m.weeks[0])}부터 {day(m.weeks.at(-1)!)}까지 네 주, {m.regions}개 지역, AI {m.services}곳의 답. <a href="https://www.genrank.com/ko-kr/c/services-care-funeral">GenRank.com 원문</a> · <a href="/how#told">세는 방법</a></p>
      </section>
    </div></main>);
}
