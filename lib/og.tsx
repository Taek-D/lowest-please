import "server-only";
import fs from "node:fs"; import path from "node:path"; import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
const font = (f: string) => fs.readFileSync(path.join(process.cwd(), "assets", f));
export function card(lines: string[], left: string, right: string) {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#d9deda", fontFamily: "L, P" }}>
    <div style={{ height: 400, background: "#0f1210", color: "#f6f7f3", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(180deg)", fontSize: 66, lineHeight: 1.4 }}>{lines.map((l) => <div key={l} style={{ display: "flex" }}>{l}</div>)}</div>
    <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px", color: "#121513" }}><div style={{ display: "flex", fontSize: left.length > 20 ? 44 : 56 }}>{left}</div><div style={{ display: "flex", fontSize: 32, marginTop: 12, color: "#4c5650" }}>{right}</div></div>
  </div>, { ...size, fonts: [{ name: "L", data: font("og-la.woff"), weight: 700, style: "normal" }, { name: "P", data: font("og-ko.woff"), weight: 700, style: "normal" }] });
}

