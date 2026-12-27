"use client";
import { useEffect, useState } from "react";
/** 누른 화면이 늦게 열릴 때 알린다. 처음 여는 지역은 GenRank.com 답을 기다리느라 몇 초 걸릴 수 있다. */
export default function Going() {
  const [to, setTo] = useState("");
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.("a"); if (!a || a.origin !== location.origin || !/^\/(r|h|compare)/.test(a.pathname)) return;
      clearTimeout(t); t = setTimeout(() => setTo(a.textContent?.trim().slice(0, 24) || "다음 화면"), 500);
    };
    const back = () => { clearTimeout(t); setTo(""); };
    addEventListener("click", click); addEventListener("pageshow", back);
    return () => { clearTimeout(t); removeEventListener("click", click); removeEventListener("pageshow", back); };
  }, []);
  return <p className={to ? "going" : "going off"} role="status">{to && <>여는 중입니다: {to}<small>처음 여는 곳은 AI 답을 받느라 몇 초 걸립니다. 6초가 지나면 가격표만 먼저 보여 드립니다.</small></>}</p>;
}