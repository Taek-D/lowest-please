"use client";
import { useEffect, useState } from "react";
import { compareUrl, save, useKept, type Kept } from "../../lib/kept";
import { KINDS, won, type Kind } from "../../lib/say";
type Pick = Partial<Record<Kind, { p: number }>>;
/** 다시 왔을 때: 담아 둔 곳, 정하던 곳, 정한 값 */
export default function Last() {
  const kept = useKept(); const [last, setLast] = useState<Kept | null>(null); const [picks, setPicks] = useState<Record<string, Pick>>({});
  useEffect(() => { try {
    const v = JSON.parse(localStorage.getItem("lowest:last") || "null") as Kept | null; if (v?.id) setLast(v);
    const p: Record<string, Pick> = {}; for (const x of [...kept, ...(v?.id ? [v] : [])]) { const s = JSON.parse(localStorage.getItem("lowest:v2:" + x.id) || "null"); if (s) p[x.id] = s; } setPicks(p);
  } catch {} }, [kept]);
  const rows = [...(last && !kept.some((x) => x.id === last.id) ? [last] : []), ...kept]; if (!rows.length) return null;
  const told = (id: string) => KINDS.filter((k) => picks[id]?.[k]).map((k) => `${k} ${won(picks[id]![k]!.p)}`).join(", ");
  return (<section className="memo again" aria-label="보던 곳"><h2 className="who sub">보던 곳</h2>
    <ul>{rows.map((x) => <li key={x.id}><a href={"/h/" + encodeURIComponent(x.id)}><b>{x.name}</b><small className="num">{told(x.id) ? `정한 것: ${told(x.id)}. 이어서 정하기` : "아직 정한 값이 없습니다"}</small></a>
      {kept.some((k) => k.id === x.id) && <button className="link" aria-label={x.name + " 빼기"} onClick={() => save(kept.filter((k) => k.id !== x.id))}>빼기</button>}</li>)}</ul>
    {kept.length > 1 && <a className="btn on" href={compareUrl(kept)}>담은 {kept.length}곳 견주기</a>}</section>);
}