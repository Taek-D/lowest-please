import type { Why } from "../../lib/genrank";
const TEXT: Record<Why, string> = {
  slow: "GenRank.com 답이 6초 안에 오지 않아 기다리지 않고 가격표부터 보여 드립니다.",
  busy: "지금 요청이 몰려 GenRank.com 답을 받지 못했습니다.",
  empty: "GenRank.com에 이번 주 답이 아직 올라오지 않았습니다.",
  down: "GenRank.com에서 오류가 나 이번 주 답을 받지 못했습니다.",
  "no-key": "이번 주 답을 받지 못했습니다.",
};
/** 까닭과, 그래도 쓸 수 있는 것과, 언제 다시 되는지를 함께 적는다. */
export default function NoAnswer({ why, href }: { why: Why; href: string }) {
  return <p className="miss" role="status"><b>{TEXT[why]}</b> 아래 값은 저장해 둔 정부 가격표라 그대로 쓸 수 있습니다. AI 답은 1분 뒤부터 다시 받습니다. <a href={href}>다시 열기</a></p>;
}