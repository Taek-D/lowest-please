import fs from "node:fs"; import path from "node:path";
// 저장소에 들어갈 파일과 브라우저용 파일에 키 꼴이나 답 원문이 없는지 본다. 값은 출력하지 않는다.
const root = new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"); let bad = 0;
const skip = new Set(["node_modules", ".next", ".git", ".cache", "raw"]);
const look = (p) => { const t = fs.readFileSync(p, "utf8"); if (/grk_[A-Za-z0-9_-]{8,}/.test(t)) { bad++; console.error("키 꼴:", p); } if (/"response_text"\s*:/.test(t)) { bad++; console.error("답 원문:", p); } };
const walk = (d, s = skip) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (s.has(f.name) || f.name.startsWith(".env")) continue; const p = path.join(d, f.name); if (f.isDirectory()) walk(p, s); else if (/\.(ts|tsx|mjs|js|json|md|css|html|txt)$/.test(f.name)) look(p); } };
walk(root); const st = path.join(root, ".next", "static"); if (fs.existsSync(st)) walk(st, new Set());
if (bad) process.exit(1); console.log("키와 답 원문 없음");
