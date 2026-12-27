import type { Metadata, Viewport } from "next";
import "@fontsource/gowun-batang/700.css";
import "@fontsource/ibm-plex-sans-kr/400.css";
import "@fontsource/ibm-plex-sans-kr/700.css";
import "./globals.css";
import Going from "./ui/Going";
import { SITE } from "../lib/site";
import { PRICE_DATE } from "../lib/homes";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "제일 낮은 걸로 보여 주세요: 장례식장 빈소, 관, 수의 값", template: "%s | 제일 낮은 걸로 보여 주세요" },
  description: "장례식장이 나라에 등록한 가격표에서 제일 낮은 빈소, 관, 수의를 찾아 직원에게 보일 문장으로 바꿉니다.",
  openGraph: { type: "website", locale: "ko_KR", siteName: "제일 낮은 걸로 보여 주세요" },
  alternates: { canonical: "./" },
};
export const viewport: Viewport = { themeColor: "#0f1210", width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<html lang="ko"><body><a className="skip" href="#mine">가격표로 바로 가기</a>{children}<Going />
    <footer><div>
      <p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> (AI 답), 보건복지부 장례식장 가격정보 {PRICE_DATE} (가격표)</p>
      <p><a href="/">처음으로</a> · <a href="/compare">담아 둔 곳 견주기</a> · <a href="/how">어떻게 세었나</a></p>
    </div></footer></body></html>);
}
