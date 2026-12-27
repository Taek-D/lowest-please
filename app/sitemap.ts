import type { MetadataRoute } from "next"; import { HOMES, REGIONS } from "../lib/homes"; import { SITE } from "../lib/site";
export default function sitemap(): MetadataRoute.Sitemap { return ["/", "/how", "/compare", ...REGIONS.map((r) => "/r/" + r.slug), ...HOMES.map((h) => "/h/" + encodeURIComponent(h.id))].map((u) => ({ url: SITE + u })); }
