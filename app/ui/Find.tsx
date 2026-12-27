"use client";
import { useEffect, useRef, useState } from "react";
type Hit = { id: string; name: string; where: string; room: number | null; coffin: number | null };
type Miss = { name: string; why: "same" | "place" | "none"; where: string[] };
const won = (n: number) => n.toLocaleString("ko-KR") + "원"; const E_SKY = "https://www.15774129.go.kr/portal/esky/fnlfac/fac_list.do?menuId=M0001000100000000";
const why = (m: Miss) => m.why === "same" ? `같은 이름이 ${m.where.length}곳(${[...new Set(m.where)].join(", ")})인데 가격표에는 이름만 있어 어느 집 값인지 알 수 없습니다.` : m.why === "place" ? "가격표에는 있으나 주소 자료와 이름이 맞지 않아 싣지 못했습니다." : "등록된 가격표에서 관과 수의를 찾지 못했습니다.";
export default function Find() {
  const [q, setQ] = useState(""); const [res, setRes] = useState<{ q: string; hits: Hit[]; missing: Miss[] } | null>(null); const [bad, setBad] = useState(false); const [note, setNote] = useState(""); const [wait, setWait] = useState(false); const n = useRef(0); const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const v = q.trim(); setNote(""); setWait(false); if (!v) { setRes(null); setBad(false); return; } const my = ++n.current; const slow = setTimeout(() => my === n.current && setWait(true), 700);
    const t = setTimeout(async () => { try { const r = await fetch("/api/find?q=" + encodeURIComponent(v), { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw 0; const j = await r.json(); if (my === n.current) { setRes({ q: v, ...j }); setBad(false); } } catch { if (my === n.current) { setBad(true); setRes(null); } } finally { clearTimeout(slow); if (my === n.current) setWait(false); } }, 160);
    return () => { clearTimeout(t); clearTimeout(slow); };
  }, [q]);
  // 한 곳으로 좁혀졌을 때만 옮긴다. 여러 곳이면 고르게 한다.
  const go = () => { if (!res || res.q !== q.trim()) return; const same = res.hits.filter((h) => h.name.replace(/\s/g, "") === res.q.replace(/\s/g, "")); const one = res.hits.length === 1 && !res.missing.length ? res.hits[0] : same.length === 1 && !res.missing.length ? same[0] : null; if (one) location.href = "/h/" + encodeURIComponent(one.id); else if (res.hits.length) { setNote("여러 곳이 나왔습니다. 아래에서 골라 주세요."); box.current?.querySelector("a")?.focus(); } };
  const exact = (m: Miss) => m.name.replace(/\s/g, "") === res?.q.replace(/\s/g, ""); const gone = (m: Miss) => <li className="none" key={m.name + m.why}><b>{m.name}</b><small>{why(m)} <a href={E_SKY}>e하늘에서 직접 보기</a></small></li>;
  return (<div className="find"><label htmlFor="q">장례식장 이름</label>
    <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름, 병원, 동네" autoComplete="off" enterKeyHint="search" maxLength={40} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) go(); }} />
    {note && <p className="told" role="alert">{note}</p>}{wait && <p className="told" role="status">찾는 중입니다. 연결이 느립니다.</p>}
    <div ref={box} role="status">{res && <ul className="hits">{res.missing.filter(exact).map(gone)}{res.hits.map((h) => <li key={h.id}><a href={"/h/" + encodeURIComponent(h.id)}>{h.name}<small>{h.where}{h.room ? ` · 제일 낮은 방 ${won(h.room)}` : h.coffin ? ` · 제일 낮은 관 ${won(h.coffin)}` : ""}</small></a></li>)}
      {res.missing.filter((m) => !exact(m)).map(gone)}
      {!res.hits.length && !res.missing.length && <li className="none">자료에서 찾지 못했습니다. 이름의 앞 두세 글자나 동네 이름으로 다시 찾아 보세요. <a href={E_SKY}>e하늘 장례식장 목록</a>이나 전화 <a href="tel:15774129">1577-4129</a>에서도 물을 수 있습니다.</li>}</ul>}
      {bad && <p className="told">연결이 끊기거나 너무 늦어 찾지 못했습니다. <button className="link" onClick={() => setQ((x) => x.endsWith(" ") ? x.trimEnd() : x + " ")}>다시 찾기</button></p>}</div></div>);
}