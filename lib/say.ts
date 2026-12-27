// 맞은편 직원에게 보여 줄 문장. 한 줄이 화면 한 줄이다.
export type Kind = "빈소" | "관" | "수의";
export const KINDS: Kind[] = ["빈소", "관", "수의"];
export type Step = "ask" | "missing" | "keep" | "done" | "before";
/** 계약 전에 물을 것. 가격표만으로 알 수 없고, 나중에 값이 늘어나는 것들이다. */
export const BEFORE = [
  { id: "days", label: "빈소를 며칠로 셈하는지", lines: ["빈소 값은", "언제부터 언제까지로", "셈하나요?"] },
  { id: "extra", label: "따로 드는 값", lines: ["안치, 입관, 청소처럼", "따로 내는 값도", "알려 주세요."] },
  { id: "food", label: "음식 주문", lines: ["음식은 몇 인분부터", "주문하나요?", "줄일 수도 있나요?"] },
  { id: "bring", label: "밖에서 사 오는 것", lines: ["관과 수의를", "밖에서 사 와도", "되나요?"] },
  { id: "paper", label: "견적서", lines: ["정한 값을 하나씩 적은", "견적서를", "받을 수 있을까요?"] },
] as const;
export const won = (n: number) => n.toLocaleString("ko-KR") + "원";
type Sum = Partial<Record<Kind, { p: number }>>;
const KEY: Record<Kind, string> = { 빈소: "r", 관: "c", 수의: "s" };
/** 가족에게 보내는 주소 뒤에 붙는 값. 이름이나 연락처는 넣지 않는다. */
export const packPick = (p: Sum) => "#" + KINDS.filter((k) => p[k]).map((k) => KEY[k] + "=" + p[k]!.p).join("&");
export function readPick<T extends { p: number }>(hash: string, lists: Record<Kind, T[]>): Partial<Record<Kind, T>> | null {
  const q = new URLSearchParams(hash.replace(/^#/, "")); const out: Partial<Record<Kind, T>> = {};
  for (const k of KINDS) { const v = q.get(KEY[k]); const x = v && /^\d{1,9}$/.test(v) ? lists[k].find((i) => i.p === Number(v)) : undefined; if (x) out[k] = x; }
  return Object.keys(out).length ? out : null;
}
const it = { 빈소: { i: "이 방이", ro: "이 방으로" }, 관: { i: "이 관이", ro: "이 관으로" }, 수의: { i: "이 수의가", ro: "이 수의로" } };
const eul = (k: Kind) => (k === "관" ? "관을" : k + "를");

export type Ctx = { step: Step; kind: Kind; price: number | null; lowest: boolean; /** 제일 낮은 것과 값이 같은 다른 것 */ same?: boolean; unsure?: boolean; hour?: number; town?: boolean; picked?: Partial<Record<Kind, number>> };
export function say({ step, kind, price, lowest, same, unsure, hour, town, picked }: Ctx): string[] {
  if (step === "done") return ["저희는 이렇게 정했습니다.", ...KINDS.filter((k) => picked?.[k]).map((k) => (k === "빈소" ? "빈소 하루 " : k + " ") + won(picked![k]!)), "이대로 적어 주세요."];
  if (price === null) return ["가격표에 있는 것 중", `제일 낮은 ${eul(kind)}`, "보여 주세요."];
  if (step === "missing") return kind === "빈소" ? ["그 방이 비어 있지 않으면", "그다음 낮은 방을", "보여 주세요."] : ["나라에 등록된 가격표에는", `${it[kind].i} 있습니다.`, "지금 없으면", "그다음 낮은 것을", "보여 주세요."];
  if (step === "keep") return ["설명 고맙습니다.", `저희는 ${it[kind].ro}`, "하겠습니다."];
  if (unsure && kind === "빈소") return ["가격표에 있는", `하루 ${won(price)}인 값에`, "분향실과 접객실이", "모두 들어 있나요?"];
  if (unsure) return ["가격표에 있는", `${won(price)}짜리 ${kind === "관" ? "관이" : "수의가"}`, "어떤 것인지", "알려 주세요."];
  if (kind === "빈소") {
    const day = hour ? [`시간당 ${won(hour)},`, `하루 ${won(price)}인 방을`] : [`하루 ${won(price)}인 방을`];
    if (lowest && town) return ["사는 곳에 따라", "값이 다르다고 알고 있습니다.", "저희가 낼 하루 값은", "얼마인가요?"];
    if (lowest) return ["가격표에서 제일 낮은", ...day, "볼 수 있을까요?"];
    return same ? ["그 방이 비어 있지 않으면", "값이 같은 다른 방을", "볼 수 있을까요?"] : ["가격표에 있는", ...day, "볼 수 있을까요?"];
  }
  return lowest ? ["가격표에 있는 것 중", `제일 낮은 ${eul(kind)}`, "보여 주세요."] : same ? [`${won(price)}짜리 가운데`, `다른 ${eul(kind)}`, "보여 주세요."] : ["가격표에 있는", `${won(price)}짜리 ${eul(kind)}`, "보여 주세요."];
}