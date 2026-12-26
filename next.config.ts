import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";

// 로컬에서는 한 단계 위 .env.local의 키를 함께 쓴다. 배포 환경에서는 환경 변수만 쓴다.
if (!process.env.GENRANK_API_KEY) {
  try {
    const t = fs.readFileSync(path.join(process.cwd(), "..", ".env.local"), "utf8");
    const m = t.match(/^\s*GENRANK_API_KEY\s*=\s*["']?([^"'\s]+)/m);
    if (m) process.env.GENRANK_API_KEY = m[1];
  } catch {}
}

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
    ] }];
  },
};
export default config;
