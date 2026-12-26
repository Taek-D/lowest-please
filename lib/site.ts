export const SITE = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "http://localhost:4320");
export const day = (s: string) => { const [, m, d] = s.split("-"); return `${Number(m)}월 ${Number(d)}일`; };
