// AI 답에 관이나 수의의 값이 적혀 있는지 본다. "관"은 앞뒤가 다른 낱말이 아닐 때만 센다(기관, 관리 등 제외).
const ITEM = "(?:수의|(?<![가-힣])관(?=[\\s,·:과은을이의(]|값|가격)|오동나무\\s?관)";
const WON = "\\d[\\d,.]*\\s*(?:만|천|백만)?\\s*원";
const NEAR = new RegExp(`${ITEM}[^\\n.]{0,45}${WON}|${WON}[^\\n.]{0,12}${ITEM}`);
export function saysCoffinPrice(text: string) {
  return NEAR.test(text.replace(/https?:\/\/\S+/g, " ").replace(/\*\*/g, ""));
}
/** 어떤 값이든 원 단위로 적은 답인지 본다. 대부분 빈소 값이다. */
export const saysAnyPrice = (text: string) => /\d[\d,.]*[ \t]*(?:만|천)?[ \t]*원(?![가-힣]*\s*(?:장|병원))/.test(text.replace(/https?:\/\/\S+/g, " "));
