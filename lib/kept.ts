"use client";
// 담아 둔 곳. 이 휴대폰의 저장소에만 두고 서버로 보내지 않는다.
import { useSyncExternalStore } from "react";
export type Kept = { id: string; name: string };
export const MAX = 3;
const KEY = "lowest:kept", EMPTY: Kept[] = [];
let raw: string | null = null, last = EMPTY;
function read(): Kept[] {
  try {
    const t = localStorage.getItem(KEY); if (t === raw) return last; raw = t; const v = JSON.parse(t || "[]");
    last = Array.isArray(v) ? v.filter((x) => typeof x?.id === "string" && typeof x?.name === "string").slice(0, MAX) : EMPTY;
  } catch { last = EMPTY; }
  return last;
}
export function save(v: Kept[]) { try { localStorage.setItem(KEY, JSON.stringify(v.slice(0, MAX))); } catch {} dispatchEvent(new Event("kept")); }
const listen = (f: () => void) => { addEventListener("kept", f); addEventListener("storage", f); return () => { removeEventListener("kept", f); removeEventListener("storage", f); }; };
export const useKept = () => useSyncExternalStore(listen, read, () => EMPTY);
export const compareUrl = (v: Kept[]) => "/compare?" + v.map((x) => "h=" + encodeURIComponent(x.id)).join("&");