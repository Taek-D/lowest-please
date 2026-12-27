"use client";
import { useEffect, useState } from "react";
import { compareUrl, save, useKept } from "../../lib/kept";
import { KINDS, won, type Kind } from "../../lib/say";
type Low = { n: string; p: number } | null; type H = { id: string; name: string; where: string; tel: string; low: Record<Kind, Low> };
const DAYS = [1, 2, 3];
export default function Compare({ homes, date }: { homes: H[]; date: string }) {
  const kept = useKept(); const [days, setDays] = useState(1); const [sent, setSent] = useState("");
  // 주소에 담은 곳이 없으면 이 휴대폰에 담아 둔 곳으로 연다.
  useEffect(() => { if (!homes.length && kept.length) location.replace(compareUrl(kept)); }, [homes.length, kept]);
  if (!homes.length) return (<><h1 className="title">담아 둔 곳 견주기</h1><p className="lead">아직 담아 둔 곳이 없습니다. 지역이나 장례식장 화면에서 "담기"를 누르면 세 곳까지 나란히 볼 수 있습니다.</p><p className="lead"><a href="/">장례식장 찾기</a></p></>);
  const mine = homes.every((h) => kept.some((k) => k.id === h.id));
  const total = (h: H) => (h.low.빈소 && h.low.관 && h.low.수의 ? h.low.빈소.p * days + h.low.관.p + h.low.수의.p : null);
  const by = (f: (h: H) => number | null) => [...homes].sort((a, b) => (f(a) ?? Infinity) - (f(b) ?? Infinity));
  const share = async () => { const url = location.origin + compareUrl(homes); const t = ["장례식장 " + homes.length + "곳의 등록된 제일 낮은 값", ...homes.map((h) => `${h.name}: ${KINDS.map((k) => (k === "빈소" ? "빈소 하루 " : k + " ") + (h.low[k] ? won(h.low[k]!.p) : "확인 필요")).join(", ")}`), `가격표 기준일 ${date}. 지금 값은 직원에게 확인해 주세요.`].join("\n"); try { if (navigator.share) await navigator.share({ text: t, url }); else { await navigator.clipboard.writeText(t + "\n" + url); setSent("글을 복사했습니다. 가족 대화방에 붙여 넣으세요."); } } catch (e) { if ((e as Error).name !== "AbortError") setSent("보내기가 안 됩니다. 이 화면을 캡처해 보내 주세요."); } };
  const Line = ({ h, p, n }: { h: H; p: number | null; n?: string }) => <li><span>{h.name}{n && <small>{n}</small>}</span><b className="num">{p ? won(p) : "확인 필요"}</b></li>;
  return (<><h1 className="who">{homes.length > 1 ? `장례식장 ${homes.length}곳 견주기` : homes[0].name}</h1>
    <p className="small meta">집마다 나라에 등록한 제일 낮은 값입니다. 가격표 기준일 {date.replaceAll("-", ". ")}.</p>
    {homes.length === 1 && <p className="note">한 곳만 담겨 있습니다. <a href="/">다른 곳을 더 찾아 담기</a></p>}
    {KINDS.map((k) => <section className="versus" key={k}><h2 className="h2">{k === "빈소" ? "제일 낮은 방, 하루" : "제일 낮은 " + k}</h2><ul>{by((h) => h.low[k]?.p ?? null).map((h) => <Line key={h.id} h={h} p={h.low[k]?.p ?? null} n={h.low[k]?.n} />)}</ul></section>)}
    <section className="versus"><h2 className="h2">셋을 더하면</h2>
      <div className="days" role="group" aria-label="빈소를 쓰는 날">{DAYS.map((d) => <button key={d} aria-pressed={d === days} onClick={() => setDays(d)}>빈소 {d}일</button>)}</div>
      <ul>{by(total).map((h) => <Line key={h.id} h={h} p={total(h)} />)}</ul>
      <p className="small note">빈소 {days}일에 관과 수의 하나씩입니다. 음식, 안치와 입관, 차량, 화장 값은 들어 있지 않습니다. 확인 필요는 등록된 줄만으로 말할 수 없는 값입니다.</p></section>
    <section><h2 className="h2">이제 할 일</h2><p>방이 비었는지, 지금도 이 값인지는 전화로 물어야 합니다.</p>
      <ul className="calls">{homes.map((h) => <li key={h.id}><b>{h.name}</b><small>{h.where}</small><span><a href={"/h/" + encodeURIComponent(h.id)}>열어서 정하기</a>{h.tel && <a href={"tel:" + h.tel.replace(/[^\d]/g, "")}>전화 {h.tel}</a>}</span></li>)}</ul>
      <button className="btn on" onClick={share}>가족에게 이 화면 보내기</button><p className="told" role="status">{sent}</p>
      {!mine && <button className="btn" onClick={() => save(homes.map(({ id, name }) => ({ id, name })))}>이 {homes.length}곳을 내 휴대폰에 담기</button>}</section></>);
}