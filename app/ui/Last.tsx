"use client";
import { useEffect, useState } from "react";
export default function Last() {
  const [v, setV] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => { try { setV(JSON.parse(localStorage.getItem("lowest:last") || "null")); } catch {} }, []);
  return v ? <a className="keep" href={"/h/" + encodeURIComponent(v.id)}>{v.name}에서 정하던 것 이어 보기</a> : null;
}
