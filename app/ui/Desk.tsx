"use client";
import { useEffect, useRef, useState } from "react";
import { BEFORE, KINDS, packPick, readPick, say, won, type Kind, type Step } from "../../lib/say";
import { byTown, condition, lowestAt, type Item } from "../../lib/pick";
type Pick = Partial<Record<Kind, Item>>;
const weave = (s: string) => /대마|삼베|아마/.test(s) ? "6px" : /저마|마/.test(s) ? "5px" : /명주|견|인견/.test(s) ? "3px" : "4px";
const area = (x: Item) => { const s = x.n + " " + x.d; const p = s.match(/(\d+(?:\.\d+)?)\s*평/); const m = s.match(/(\d+(?:\.\d+)?)\s*(?:㎡|m2|m²)/i); const v = p ? Number(p[1]) : m ? Number(m[1]) / 3.306 : 0; return v >= 5 && v < 500 ? v : 0; };
/** 제일 낮은 방을 말하지 못하는 까닭. 확실하지 않으면 없다고 하지 않는다. */
const WHY: Record<string, string> = { nounit: "하루 값인지 시간당 값인지 적혀 있지 않아", days: "이틀이나 사흘, 또는 장례 기간 전체를 묶은 값으로 적혀 있어", split: "분향실과 접객실 값이 따로 적혀 있어", vague: "어느 방의 하루 값인지 분명하지 않은 줄이 있어", cond: "할인이나 조건이 붙은 값만 적혀 있어" };
const obj = (k: Kind) => (k === "관" ? "관을" : k + "를");

export default function Desk({ id, name, rooms, why, coffins, shrouds, priceDate, head, rest, tel }: { id: string; name: string; tel?: string; rooms: Item[]; why?: string; coffins: Item[]; shrouds: Item[]; priceDate: string; head: React.ReactNode; rest: React.ReactNode }) {
  const lists: Record<Kind, Item[]> = { 빈소: rooms, 관: coffins, 수의: shrouds }; const have = KINDS.filter((k) => lists[k].length);
  const start = (l: Item[]) => Math.max(0, lowestAt(l));
  const [kind, setKind] = useState<Kind>(have[0]); const [at, setAt] = useState<Record<Kind, number>>({ 빈소: start(rooms), 관: start(coffins), 수의: start(shrouds) });
  const [step, setStep] = useState<Step>("ask"); const [open, setOpen] = useState(false); const [flip, setFlip] = useState<boolean | null>(null); const [all, setAll] = useState(false);
  const [pick, setPick] = useState<Pick>({}); const [got, setGot] = useState<Pick | null>(null); const [told, setTold] = useState(""); const [ask, setAsk] = useState(0); const [asked, setAsked] = useState<string[]>([]); const [sent, setSent] = useState("");
  const close = useRef<HTMLButtonElement>(null); const opener = useRef<HTMLButtonElement>(null); const tabs = useRef<HTMLDivElement>(null);
  const list = lists[kind]; const i = at[kind]; const item = list[i] ?? null; const low = lowestAt(list); const town = byTown(rooms); const cond = condition(list);
  const lines = step === "before" ? [...BEFORE[ask].lines] : say({ step, kind, price: item?.p ?? null, lowest: i === low, same: i !== low && !item?.c && item?.p === list[low]?.p, unsure: !!item?.q, hour: item?.h, town, picked: { 빈소: pick.빈소?.p, 관: pick.관?.p, 수의: pick.수의?.p } });
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem("lowest:v2:" + id) || "null"); if (v && typeof v === "object") setPick(v); const q = JSON.parse(localStorage.getItem("lowest:asked:" + id) || "[]"); if (Array.isArray(q)) setAsked(q); } catch {} const g = readPick(location.hash, { 빈소: rooms, 관: coffins, 수의: shrouds }); if (g) setGot(g); }, [id, rooms, coffins, shrouds]);
  const keep = (p: Pick) => { setPick(p); try { if (KINDS.some((k) => p[k])) { localStorage.setItem("lowest:v2:" + id, JSON.stringify(p)); localStorage.setItem("lowest:last", JSON.stringify({ id, name })); } else { localStorage.removeItem("lowest:v2:" + id); localStorage.removeItem("lowest:last"); } } catch {} };
  const before = (n: number) => { setAsk(n); setStep("before"); setOpen(true); setTold(""); const q = [...new Set([...asked, BEFORE[n].id])]; setAsked(q); try { localStorage.setItem("lowest:asked:" + id, JSON.stringify(q)); } catch {} };
  useEffect(() => {
    if (!open) return; close.current?.focus(); let lock: { release(): Promise<void> } | null = null; let gone = false;
    (navigator as unknown as { wakeLock?: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request("screen").then((l) => { if (gone) l.release(); else lock = l; }).catch(() => {});
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; addEventListener("keydown", esc); document.body.style.overflow = "hidden"; const back = opener.current;
    return () => { gone = true; lock?.release().catch(() => {}); removeEventListener("keydown", esc); document.body.style.overflow = ""; back?.focus(); };
  }, [open]);
  const choose = (n: number) => { setAt({ ...at, [kind]: n }); setStep("ask"); setTold(""); };
  const swap = (k: Kind) => { setKind(k); setStep("ask"); setAll(false); setTold(""); };
  const decide = () => {
    if (!item) return; const p = { ...pick, [kind]: item }; keep(p); const next = have.find((k) => !p[k]);
    if (next) { swap(next); tabs.current?.scrollIntoView({ block: "start" }); setTold(`${kind} 값을 적어 두었습니다. 다음은 ${obj(next).slice(0, -1)}입니다.`); }
    else { setStep("done"); setTold(""); setTimeout(() => document.querySelector(".memo")?.scrollIntoView({ block: "center" }), 0); }
  };
  const sum = KINDS.reduce((s, k) => s + (pick[k]?.p ?? 0), 0); const tag = (k: Kind) => (k === "빈소" ? "빈소 하루" : k);
  const share = async () => { const url = location.origin + location.pathname + packPick(pick); const t = [`${name}에서 정한 것`, ...KINDS.filter((k) => pick[k]).map((k) => `${tag(k)} ${won(pick[k]!.p)} (${pick[k]!.n})`), "나라에 등록된 가격표를 보고 적었습니다. 계약 전에 값을 한 번 더 확인해 주세요."].join("\n"); try { if (navigator.share) await navigator.share({ text: t, url }); else { await navigator.clipboard.writeText(t + "\n" + url); setSent("글을 복사했습니다. 가족 대화방에 붙여 넣으세요."); } } catch (e) { if ((e as Error).name !== "AbortError") setSent("보내기가 안 됩니다. 이 화면을 캡처해 보내 주세요."); } };
  const turned = flip === null ? "turn auto" : flip ? "turn" : ""; const shown = all ? list : list.slice(0, Math.max(6, i + 1)); const turn = () => setFlip(flip === null ? matchMedia("(min-width:960px)").matches : !flip);
  const memo = (p: Pick, drop: boolean) => <dl>{KINDS.map((k) => p[k] && <div key={k}><dt>{tag(k)}<small>{p[k]!.n}</small></dt><dd className="num">{won(p[k]!.p)}{drop && <button onClick={() => { const n = { ...p }; delete n[k]; keep(n); setStep("ask"); setTold(`적어 둔 ${k} 값을 지웠습니다.`); }}>지우기</button>}</dd></div>)}</dl>;
  return (<main className="table">
    <div className="far"><button ref={opener} className="staff" onClick={() => setOpen(true)} aria-label={"직원에게 크게 보여 주기: " + lines.join(" ")}><span className={"say " + turned + (lines.length > 4 ? " long" : "")} key={lines.join()}>{lines.map((l) => <span key={l}>{l}</span>)}</span></button>
      <div className="staffbar"><button onClick={() => setOpen(true)}>크게 보여 주기</button><button onClick={turn}>글자 돌리기</button></div></div>
    <div className="mine" id="mine">{head}
      {got && <section className="memo" aria-label="가족이 보낸 것"><h2 className="who sub">가족이 보낸 것</h2>{memo(got, false)}
        <button className="btn on" onClick={() => { keep(got); setGot(null); history.replaceState(null, "", location.pathname); const next = have.find((k) => !got[k]); if (next) { swap(next); setTold(`가족이 정한 값을 옮겨 적었습니다. 다음은 ${obj(next).slice(0, -1)}입니다.`); } else { setStep("done"); setTold("가족이 정한 값을 옮겨 적었습니다. 계약 전에 물을 것이 아래에 있습니다."); } }}>이어서 정하기</button><button className="btn" onClick={() => { setGot(null); history.replaceState(null, "", location.pathname); }}>따로 보기</button></section>}
      {have.length > 1 && <div ref={tabs} className="tabs" role="group" aria-label="볼 것">{have.map((k) => <button key={k} aria-pressed={kind === k} onClick={() => swap(k)}>{k}</button>)}</div>}
      <p className={told ? "told" : ""} role="status">{told}</p>
      {kind === "빈소" && list[low] && <Low room={list[low]} cond={cond} town={town} date={priceDate} />}
      {!rooms.length && <p className="small note">{!why || why === "none" ? "이 자료에서는 빈소 값을 찾지 못했습니다." : <>{WHY[why] ? `빈소 값은 ${WHY[why]} 제일 낮은 방을 말하지 않았습니다.` : `제일 낮은 방을 말하지 않았습니다. 까닭은 이렇습니다. ${why}.`} 등록된 그대로는 맨 아래에 있습니다.</>} 직원에게 가격표를 보여 달라고 하세요.</p>}
      {list.length > 1 ? <p className="span num">{kind === "빈소" ? `하루 값을 읽을 수 있는 방은 ${list.length}줄` : `가격표에 ${list.length}가지`}, {won(list[0].p)}부터 {won(list.at(-1)!.p)}까지입니다.</p> : <p className="span num">가격표에 한 가지만 올라 있습니다.</p>}
      <ul className="items">{shown.map((x, n) => <li key={n}><button aria-pressed={n === i} onClick={() => choose(n)}>
        {kind === "빈소" ? (area(x) ? <i className="floor" style={{ width: Math.round(4.2 * Math.sqrt(area(x))), height: Math.round(3.2 * Math.sqrt(area(x))) }} aria-hidden /> : <i className="floor no" aria-hidden />) : kind === "관" ? (x.t ? <i className="board" style={{ height: Math.round(x.t * 17) }} aria-hidden /> : <i className="board no" aria-hidden />) : <i className="cloth" style={{ "--g": weave(x.k + x.d) } as React.CSSProperties} aria-hidden />}
        <span><b>{x.n}</b>{(x.d || x.t) && <small>{x.t ? `판자 두께 ${x.t}치` : ""}{x.t && x.d ? " · " : ""}{x.d}</small>}{x.h && <small>시간당 {won(x.h)}을 24시간으로 셈했습니다</small>}{x.q && <small className="ask">직원에게 확인: {x.q}</small>}</span>
        <span className="p num">{won(x.p)}{n === low ? <span className="low">제일 낮음</span> : x.c && (n < low || byTown(list)) ? <span className="low">조건 있음</span> : null}</span></button></li>)}</ul>
      {!all && list.length > shown.length && <button className="more" onClick={() => setAll(true)}>나머지 {list.length - shown.length}가지 더 보기</button>}
      <p className="small note">{kind === "빈소" ? "네모는 가격표에 적힌 넓이입니다. 점선은 넓이가 적혀 있지 않은 방입니다. 지금 비어 있는지는 가격표로 알 수 없습니다." : kind === "관" ? "나무 그림의 높이는 가격표에 적힌 판자 두께입니다. 점선은 두께가 적혀 있지 않은 관입니다." : ""}{kind !== "빈소" && ` ${obj(kind)} 하나만 따로 살 수 있는지는 가격표에 없습니다. 직원에게 물어보세요.`}</p>
      <section className="reply"><h2>직원의 답에 맞춰 문장을 바꿉니다</h2><div className="do">
        <button className="btn" aria-pressed={step === "missing"} onClick={() => { setStep("missing"); setTold(""); }}>{kind === "빈소" ? "그 방은 지금 차 있다고 합니다" : "지금은 없다고 합니다"}</button>
        {step === "missing" && i < list.length - 1 && <button className="btn on" onClick={() => choose(i + 1)}>그다음 {kind}, {won(list[i + 1].p)} 묻기</button>}
        <button className={"btn" + (step === "keep" ? " on" : "")} onClick={() => { setStep("keep"); setTold(""); }}>다른 것을 보여 줍니다</button>
        {step !== "missing" && <button className="btn on" onClick={decide}>{kind === "빈소" ? "이 방" : "이 " + kind}, {item ? won(item.p) : ""}{kind === "빈소" ? "으로" : "에"} 정했습니다</button>}</div></section>
      {KINDS.filter((k) => !lists[k].length && k !== "빈소").map((k) => <p className="small note" key={k}>이 자료에서는 {obj(k)} 찾지 못했습니다. 직원에게 가격표를 보여 달라고 하세요.</p>)}
      {KINDS.some((k) => pick[k]) && <section className="memo" aria-label="정한 것"><h2 className="who sub">정한 것</h2>{memo(pick, true)}
        {!pick.빈소 && pick.관 && pick.수의 && <p className="sumline num">관과 수의를 더하면 {won(sum)}입니다.</p>}
        {pick.빈소 && <p className="small">빈소 값은 하루치입니다. 며칠 쓰는지에 따라 달라집니다.</p>}
        <button className="btn" onClick={() => { setStep("done"); setOpen(true); }}>직원에게 보여 주기</button><button className="btn on" onClick={share}>가족에게 보내기</button><p className="told" role="status">{sent}</p>
        <p className="small">받은 가족은 이 주소에서 남은 것을 이어서 정할 수 있습니다.{asked.length < BEFORE.length && ` 계약 전에 물을 것이 ${BEFORE.length - asked.length}가지 남았습니다.`}</p>
        <p className="small">이 휴대폰에만 적혀 있습니다. <button className="link" onClick={() => { keep({}); setStep("ask"); }}>모두 지우기</button></p></section>}
      <section className="before"><h2 className="h2">계약 전에 물을 것</h2><p>위의 세 값에는 들어 있지 않은 것입니다. 누르면 직원에게 보일 문장으로 크게 나옵니다.</p>
        <ul>{BEFORE.map((b, n) => <li key={b.id}><button onClick={() => before(n)}><span>{b.label}<small>{b.lines.join(" ")}</small></span><i>{asked.includes(b.id) ? "보여 줌" : "보여 주기"}</i></button></li>)}</ul>
        {tel && <p className="small note">아직 가지 않았다면 전화로 먼저 물을 수 있습니다. <a href={"tel:" + tel.replace(/[^\d]/g, "")}>{tel}</a></p>}</section>
      {rest}</div>
    {!open && <button className="bar" onClick={() => setOpen(true)}>직원에게 보여 주기<small>{step === "done" ? "정한 것" : step === "before" ? "계약 전에 묻는 말" : step === "missing" ? "그다음 것을 묻는 말" : step === "keep" ? "이것으로 하겠다는 말" : item?.q ? "어떤 것인지 묻는 말" : i === low ? `제일 낮은 ${kind}` : item ? `${won(item.p)} ${kind}` : ""}</small></button>}
    {open && <div className="full" role="dialog" aria-modal="true" aria-label="직원에게 보여 주는 화면"><p className={"say " + (flip === false ? "" : flip ? "turn" : "turn auto") + (lines.length > 4 ? " long" : "")}>{lines.map((l) => <span key={l}>{l}</span>)}</p><div className="foot"><button ref={close} onClick={() => setOpen(false)}>닫기</button><button onClick={turn}>글자 돌리기</button></div></div>}
  </main>);
}
function Low({ room, cond, town, date }: { room: Item; cond: Item | null; town: boolean; date: string }) {
  return (<section className="heard" aria-label="가격표에서 제일 낮은 방">
    <dl><div className="now"><dt>제일 낮은 방, 하루<small>{room.n}</small></dt><dd className="num">{won(room.p)}</dd></div>
      <div><dt>가격표 기준일</dt><dd className="num">{date.replaceAll("-", ". ")}.</dd></div></dl>
    <p className="small">{town ? "사는 곳에 따라 값이 다른 곳이라 누구나 쓰는 값을 적었습니다. " : ""}{cond ? `조건(${cond.c})이 맞으면 하루 ${won(cond.p)}인 방이 있습니다. ` : ""}장례식장이 직접 등록한 값입니다. 그 뒤에 바뀌었을 수 있으니 지금 값은 직원에게 물어보세요.</p>
  </section>);
}
