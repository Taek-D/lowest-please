// 가격표에서 빈소만 고르고 하루 값으로 맞춘다. 단위가 적혀 있지 않으면 하루 값이라고 하지 않는다.
export type Room = { n: string; d: string; p: number; unit: "일" | "시간"; c?: string; /** 직원에게 확인할 까닭 */ q?: string };
export type RoomRow = { n: string; d: string; p: number; /** 항목 */ g?: string; /** 품종 */ k?: string };
/** 제일 낮은 방을 말하지 못하는 까닭 */
export type Why = "none" | "nounit" | "days" | "split" | "vague" | "cond";
const ROOM = /빈소|분향|의전실|접객|접견실|조문실|호실|\d+\s*호|특실|일반실|특\s?\d|일반\s?\d|수용인원|VIP|[가-힣]실(?=[\s(\d]|$)|대실료|식장|평|㎡|m2|m²|실$/i;
const NOT = /염습|연습실|염실|입관|안치|영안실|발인|영결|예식|예배|버스|수시|주차|청소|관리비|(?<!접)객실|게스트|룸(?!\()|휴[게계]실?\s*사용|제단|매점|식당|폐기|수거|화장|봉안|숙소|숙박|부검|영정|감염|처치|처리|수습|초염|LED|개장|사고|냉난방|음향|세탁|환경|확장|추가|무빈소|대여|인건|DC실|도우미|현황판|미만|초과|할인(?!조건)|기도실|교육|회의|보관|탈의|방역|소독|수도|전기|가스|세척|임종|추모(?! ?\d관| 추모관|관)|참관|영안|냉장|휴면|침실|장례텔|검안|시신|빈소\s*이동|제사실/;
const PART = /분향빈소/; // 접객실 없이 분향만 하는 방
const COND = /관내|관외|(?<!실)시민(?!장례)|도민|주민|거주|국가유공|보훈대상|본원|직원|조합원|타시도|타지역|외지|부산, ?경남|수급|생활보호|감면/;
/** 시설임대료 말고도 빈소를 올린 항목이 있다. 이름이나 품종으로 분명한 줄만 방으로 읽는다. */
export function isRoomRow(r: RoomRow): boolean {
  const g = r.g ?? "시설임대료"; if (g === "시설임대료" || g === "장례식장-시설이용료") return true;
  return /^(|기타|안치실이용료|장례식장-수수료및시설물)$/.test(g) && /빈소\s*(임대|사용)|분향실\s*(임대|사용)|접객실\s*(임대|사용)|호\s*(일반실|특실|VIP)/.test(r.n + " " + (/^빈소\s*임대료/.test(r.d) ? r.d : "")) && !/추가/.test(r.n);
}
/** 방 이름과 단위에 섞여 들어온 딴말을 걷어 낸다. */
const tidy = (s: string) => s
  .replace(/\(\s*(?:관리비|청소비)[^)]*별도\s*\)|\+\s*청소비\s*[\d,]*만?원?/g, " ").replace(/,?\s*냉난방\s*겸비/g, "").replace(/[(,]\s*안치[실료]\s*포함\)?/g, " ")
  .replace(/(접객실.*?),\s*사체실,?\s*참관실\s*등?/g, "$1 ").replace(/\(?\s*단?\s*36\s*시간\s*이상일?\s*경우\s*2일\s*요금\s*발생\)?/g, " ").replace(/\(?3일\s*장례시\s*2일\s*요금\s*적용\)?/g, " ")
  .replace(/(1일\s*사용료)\s*2박\s*3일은\s*[\d,]+원?/g, "$1");
/** 셈하는 방법을 적은 말("12시간 이상은 1일로 산정")을 지운다. 남은 말에서 단위를 읽는다. */
const policy = (s: string) => s
  .replace(/24시간을\s*1일로\s*산정,?/g, "")
  .replace(/\(?\s*12\s*시간\s*이상\s*[,~]?\s*(?:24\s*시간\s*미만\s*(?:은|시)?|은|시)?\s*(?:1일로\s*(?:산정|계산))?\s*\)?/g, " ")
  .replace(/12\s*(?:시간|신간)\s*미만\s*(?:은|시|일\s*경우)?\s*(?:0\.5일|반일징수|시간\s*단위|시간\s*계산|시간당\s*계산)?/g, " ")
  .replace(/1시간\s*미만은\s*1시간\s*산정/g, " ").replace(/12시간~24시간\s*미만/g, " ");
export function rooms(raw: RoomRow[]): { list: Room[]; why: Why | null } {
  // "특 실", "V I P"처럼 띄어 쓴 이름을 붙이고, 흔한 오타를 바로잡아 읽는다.
  // 분향실이나 접객실이 따로 있는 집의 "객실"은 묵는 방이고, 그런 말이 없는 집의 "객실료"는 접객실 값이다.
  const inn = raw.some((r) => isRoomRow(r) && /빈소|분향|접객|호실|식장/.test(r.n + r.d));
  const t = (r: RoomRow) => tidy((r.n + " " + r.d).replace(/null/g, "")).replace(/특\s+실/g, "특실").replace(/V\s+I\s+P/gi, "VIP").replace(/시산\s*기준/g, "시간 기준").replace(/적객실/g, "접객실").replace(/객실\s*및\s*분향/g, "접객실및분향").replace(/(?<!접)객실(?=\s*(?:사용)?료)/g, inn ? "객실" : "접객실").replace(/접격실/g, "접객실").replace(/분양([소실])/g, "분향$1").trim();
  const skip = (s: string) => !ROOM.test(s) || PART.test(s) || NOT.test(policy(s).replace(/\([^)]*(?:휴게|샤워|화장|주방|식당|매점|청소|추가)[^)]*\)/g, "").replace(/상주\s*휴[게계]실|휴게실|가족실|화장실|샤워실|식당 ?포함/g, "")) || (/휴[게계]실|대기실/.test(s) && !/빈소|분향|접객|호실|\d+호|VIP|특실/.test(s));
  const rows = raw.filter((r) => isRoomRow(r) && r.p > 0 && (r.k !== "염습실/입관실" || /빈소|분향|접객|호실|특실|\d+\s*호/.test(r.n)) && !/\((청소|관리)(?![^)]*별도)/.test(r.n) && !skip(t(r)) && !(/비품|집기/.test(r.n) && !/접객|빈소/.test(r.n)));
  if (!rows.length) {
    // 방 같은 줄이 있는데 읽지 않은 까닭을 남긴다. 아무 줄도 없을 때만 none이다.
    const left = raw.filter((r) => (r.g ?? "시설임대료") === "시설임대료" && r.p > 0 && !/염습|입관|안치|수시|초렴|발인|영결|예식|청소|관리비|폐기|소독|상조/.test(t(r).replace(/안치[실료]\s*포함/g, "") + (r.k ?? ""))).map(t);
    return { list: [], why: left.some((s) => /할인|D\.?C/i.test(s)) ? "cond" : left.some((s) => /3일장|2박\s*3일/.test(s)) ? "days" : left.length ? "vague" : "none" };
  }
  // 품종 칸에 "빈소+접객실"이라 적고도 분향실과 접객실 값을 따로 올린 집이 있어, 갈렸는지는 글자로만 본다.
  const seat = rows.some((r) => (/접[객견]실/.test(r.n) || /^접[객견]실/.test(r.d) || r.k === "접객실") && !/빈소|분향|접객실료 포함/.test(t(r))), altar = rows.some((r) => (/분향|빈소|의전실/.test(r.n) || /^분향실/.test(r.d) || (r.k === "빈소/분향실" && !/접[객견]/.test(t(r)))) && !/접[객견]/.test(t(r)));
  const list: Room[] = []; const loose: number[] = []; let days3 = 0;
  for (const r of rows) {
    const s = t(r);
    const out = s.replace(/\([^)]*(?:3일장|2박)[^)]*\)/g, ""); // "1일(3일장이면 이틀)"처럼 하루 값에 붙은 설명만 지운다.
    if (/3일장|2박|3일간|48시간|72시간|2일|3일|입실\s*~\s*퇴실/.test(/1일|24시간|시간당/.test(out) ? out : s)) { days3++; continue; }
    const u = policy(s), ruled = u !== s; const bare = r.d.trim();
    const each = Number(s.match(/시간\s*(?:당|=|:)?\s*([\d,]{4,})\s*(?:원|\/|$)/)?.[1].replace(/,/g, "") ?? 0); // "1시간당 7,700원"이라고 적고 금액에는 하루 값을 넣은 집
    // "1일 408,000"이나 "21000*24시간"이라고 적고 금액에는 시간당 값을 넣은 집
    const perHour = r.p < 150_000 && ([...s.matchAll(/\d[\d,]{4,}/g)].some((m) => Math.abs(r.p * 24 - Number(m[0].replace(/,/g, ""))) <= r.p * 1.5) || new RegExp("(?<![\\d,])" + r.p + "\\s*[*xX×]\\s*24").test(s.replace(/,/g, "")));
    // 시간당 얼마인지 글자로 적고, 금액에는 그 24배를 넣은 줄
    const by24 = r.p >= 150_000 && /시간|hr/i.test(s) && [...s.replace(/(\d)[.,](?=\d{3}(?!\d))/g, "$1").matchAll(/\d{4,6}/g)].some((m) => Number(m[0]) >= 5_000 && Math.abs(r.p - Number(m[0]) * 24) <= Number(m[0]) / 2);
    const hour = perHour || /(?<!\d)1\s*h\b/i.test(u) || /시간\s*당|시간\s*기준|1\s*시간|\(\s*시간\s*\)|\/\s*시간|\/\s*1?\s*h|^시간|시간$/i.test(u.replace(/24\s*시간|12\s*시간/g, ""));
    const day = /1\s*일|하루|1\s*박|24\s*(?:시간|h\b)|일\s*기준|\(\s*일\s*\)|\/\s*일|일당|\d\s*일\b|일간/.test(u) || bare === "일" || by24 || (each > 0 && Math.abs(r.p - each * 24) <= each * 2);
    // 시간당 값과 하루 값을 한 줄에 같이 적은 집이 있어 금액의 크기로 어느 쪽인지 정한다. 셈하는 방법만 적은 집도 같다.
    const unit = perHour ? "시간" : day && (!hour || r.p >= 150_000 || (each > 0 && r.p >= each * 20)) ? "일" : hour && r.p < 150_000 ? "시간" : ruled && !hour && !day ? (r.p >= 150_000 ? "일" : "시간") : null;
    if (!unit) { if (!hour && !COND.test(s)) loose.push(r.p); continue; }
    const p = unit === "일" ? r.p : r.p * 24; if (p < (r.k === "빈소+접객실" ? 20_000 : unit === "일" && /빈소\s*임대|장례식장\s*임대/.test(s) ? 40_000 : 60_000)) continue;
    // "(사천시민 무료제공)"은 그 사람에게만 다른 값이라는 말이고, 적힌 값은 누구나 내는 값이다.
    const open = s.replace(/\([^)]*무료\s*제공[^)]*\)|\([^)]*\)\s*무료|\([^)]*\d\d%[^)]*\)|\(할인조건[^)]*\)/g, ""); const c = /D\.?C|할인/i.test(open) ? null : (open.match(COND)?.[0] ?? (/^청주$/.test(r.d) ? "청주" : null));
    const only = !/빈소|분향|의전실|접객실료 포함/.test(s) && (/접[객견]실/.test(t({ ...r, d: "" }) + (r.k === "접객실" ? "접객실" : "")) || (!inn && /객실\s*사용료/.test(r.d)));
    // "분향실 사용료"라고만 적혀 크기도 호실도 없으면 접객실까지인지 알 수 없다.
    const alone = /분향[실소]/.test(s) && !/빈소|접[객견]|평|㎡|m2|m²|석|명|호|특실|일반실|VIP|안치|단독|일반|\d\s*분향/i.test(s) && r.k !== "빈소+접객실";
    list.push({ n: r.n.replace(/null/g, "").trim(), d: r.d.replace(/null/g, "").trim(), p, unit, ...(c && { c }), ...(only && { q: "접객실 값으로만 적혀 있어 분향실이 들어 있는지 알 수 없음" }), ...(alone && { q: "분향실 값으로만 적혀 있어 접객실이 들어 있는지 알 수 없음" }) });
  }
  if (seat && altar) return { list: [], why: "split" };
  // 같은 방을 하루 값과 시간당 값으로 두 번 적은 집은 하루 값만 남긴다.
  const days = list.filter((x) => x.unit === "일"); if (days.length) list.splice(0, list.length, ...days);
  list.sort((a, b) => a.p - b.p); const low = lowRoom(list);
  if (!low) return { list, why: list.length ? "cond" : loose.length ? "nounit" : days3 ? "days" : "nounit" };
  return loose.some((p) => p >= 100_000 && p < low.p) ? { list: [], why: "vague" } : { list, why: null };
}
/** 누구나 쓸 수 있는 방 가운데 제일 낮은 것. 사는 곳에 따라 값이 다르면 아무 조건이 없는 쪽이나 "관외" 쪽을 쓴다. */
export function lowRoom(list: Room[]) { return list.find((x) => !x.c) ?? list.find((x) => /관외|외지|타/.test(x.c!) ) ?? null; }