"use client";
import { useState } from "react";
import { compareUrl, MAX, save, useKept } from "../../lib/kept";
/** 두세 곳을 담아 견준다. small은 지역 화면의 줄에 쓴다. */
export default function Keep({ id, name, small }: { id: string; name: string; small?: boolean }) {
  const kept = useKept(); const on = kept.some((x) => x.id === id); const [full, setFull] = useState(false);
  const click = () => { if (on) { save(kept.filter((x) => x.id !== id)); setFull(false); } else if (kept.length >= MAX) setFull(true); else save([...kept, { id, name }]); };
  return (<span className={small ? "hold small" : "hold"}><button aria-pressed={on} aria-label={small ? `${name} ${on ? "담은 것 빼기" : "담기"}` : undefined} onClick={click}>{on ? (small ? "담음" : "담아 두었습니다. 빼기") : small ? "담기" : "담아 두고 다른 곳과 견주기"}</button>
    {!small && on && kept.length > 1 && <a href={compareUrl(kept)}>담은 {kept.length}곳 견주기</a>}
    {full && !on && <span role="status">세 곳까지 담습니다. <a href={compareUrl(kept)}>담은 곳 보기</a></span>}</span>);
}
/** 지역 화면 아래에 붙는 줄 */
export function KeptBar() { const kept = useKept(); return kept.length ? <a className="bar stay" href={compareUrl(kept)}>담은 {kept.length}곳 견주기<small>{kept.map((x) => x.name).join(", ")}</small></a> : null; }