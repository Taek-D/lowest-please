import { card } from "../../../lib/og"; import { regionBySlug } from "../../../lib/homes";
export const size = { width: 1200, height: 630 }; export const contentType = "image/png"; export const alt = "지역 장례식장의 제일 낮은 빈소, 관, 수의 값"; export const revalidate = 604800;
export default async function I({ params }: { params: Promise<{ slug: string }> }) { const r = regionBySlug((await params).slug); return card(["아직 정하지 않았습니다.", "가격표를 먼저 보여 주세요."], (r?.short ?? "우리 지역") + " 장례식장", "제일 낮은 빈소, 관, 수의 값"); }
