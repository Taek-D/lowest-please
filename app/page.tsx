import m from "../data/measure.json";
import Find from "./ui/Find";
import Last from "./ui/Last";
import { HOMES, REGIONS } from "../lib/homes";
import { day } from "../lib/site";

const week = m.weeks.at(-1)!;
export default function Home() {
  return (<main className="table">
    <div className="far"><div className="staff"><p className="say turn auto"><span>가격표에서</span><span>제일 낮은 방을</span><span>볼 수 있을까요?</span></p></div>
      <p className="staffbar"><span>직원에게 보이는 쪽입니다</span></p></div>
    <div className="mine" id="mine">
      <h1 className="title">제일 낮은 걸로<br />보여 주세요</h1>
      <p className="lead">장례식장은 빈소, 관, 수의 값을 나라에 등록합니다. 그 가격표에서 제일 낮은 것을 찾아 직원에게 보일 문장으로 바꿔 드립니다.</p>
      <Find />
      <Last />
      <h2 className="h2">아직 정하지 않았다면, 지역으로 보기</h2>
      <p>AI 답에 나온 장례식장을 먼저 놓고, 집마다 제일 낮은 방과 관, 수의 값을 적었습니다.</p>
      <ul className="places">{REGIONS.map((r) => <li key={r.slug}><a href={`/r/${r.slug}`}>{r.short}</a></li>)}</ul>
      <section className="fact" aria-label="세어 본 것">
        <p className="big">AI에게 장례식장을 추천해 달라고 해서 받은 답 {m.answers}편 가운데 관이나 수의 값을 적은 답은 {m.priced}편입니다.</p>
        <p>추천을 물은 답이니 없는 것이 이상한 일은 아닙니다. 그 값은 {HOMES.length}곳이 등록한 가격표에서 가져왔습니다. 물건이나 방이 지금 있는지는 직원에게 물어야 합니다.</p>
        <p className="src">{day(m.weeks[0])}부터 {day(week)}까지 세 주, {m.regions}개 지역, AI {m.services}곳. <a href="https://www.genrank.com/ko-kr/c/services-care-funeral">GenRank.com 원문</a> · <a href="/how">세는 방법</a></p>
      </section>
    </div></main>);
}