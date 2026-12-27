// GenRank.com이 느리거나 고장 났을 때의 화면을 보려고 쓰는 가짜 서버. 진짜 API 한도를 쓰지 않는다.
//   node scripts/fake-genrank.mjs slow      (slow | busy | down | empty | ok)
//   GENRANK_API_URL=http://localhost:4399 GENRANK_API_KEY=test npm start
// ok는 npm run measure -- --fetch로 받아 둔 .cache/genrank가 있을 때만 된다. 켠 채로 http://localhost:4399/mode/busy 를 열면 바뀐다.
import fs from "node:fs"; import http from "node:http";
let mode = process.argv[2] || "ok"; const dir = new URL("../.cache/genrank/", import.meta.url); let n = 0;
const newest = (slug) => { try { return fs.readdirSync(dir).filter((f) => f.startsWith("q_" + slug + "_2")).sort().at(-1); } catch { return null; } };
http.createServer((req, res) => {
  const p = new URL(req.url, "http://x").pathname; if (p.startsWith("/mode/")) { mode = p.slice(6); n = 0; return res.end(mode); } if (p === "/count") return res.end(String(n));
  n++; const slug = p.split("/")[2] || ""; const send = (s, j) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(j)); };
  if (mode === "slow") return setTimeout(() => send(200, {}), 20_000);
  if (mode === "busy") return send(429, { error: "rate limit" });
  if (mode === "down") return send(500, { error: "down" });
  if (mode === "empty") return send(200, { question: { slug, text: "" }, week_start: "2026-12-27", responses: [], entities: [], cells_4w: { from_week: "", to_week: "", cells: [] } });
  const f = newest(slug); return f ? send(200, JSON.parse(fs.readFileSync(new URL(f, dir)))) : send(404, {});
}).listen(4399, () => console.log("가짜 GenRank.com, " + mode));
