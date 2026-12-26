// 목록에서 "제일 낮은 것"이라고 말해도 되는 줄을 고른다. 말할 수 없으면 -1.
export type Item = { n: string; d: string; k: string; p: number; t?: number; /** 직원에게 확인할 까닭 */ q?: string; /** 관내 주민처럼 조건이 있는 값 */ c?: string; /** 시간당 값. p는 24시간으로 바꾼 값 */ h?: number };
export function lowestAt(list: Item[]): number {
  if (!list.length || list[0].q) return -1;
  const free = list.findIndex((x) => !x.c);
  return free >= 0 ? free : list.findIndex((x) => /관외|타/.test(x.c!));
}
export const lowestOf = (list: Item[]) => list[lowestAt(list)] ?? null;
/** 조건이 맞으면 더 낮은 값이 있을 때 그 줄. 공설의 관내 값, 본원 환자 값 같은 것이다. */
export function condition(list: Item[]): Item | null { const low = lowestOf(list); return low ? list.find((x) => x.c && x.p < low.p) ?? null : null; }
/** 사는 곳에 따라 값이 갈리는 집. AI가 말한 평균이 어느 쪽인지 알 수 없어 세지 않는다. */
export const byTown = (list: Item[]) => list.some((x) => x.c && /관내|관외|시민|도민|주민|거주|타|부산|청주/.test(x.c));
