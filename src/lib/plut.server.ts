import { businessType } from "./business-type";
import type { Listing } from "./listings";
import { parseHomeRwanda } from "./partner-listings.server";

const base = "https://plutproperties.com";
// The sale and rent pages; sold homes have their own status and are skipped
const pages = ["/status/for-rent/", "/status/for-rent/page/2/", "/status/for-sale/", "/status/for-sale/page/2/", "/property-type/commercial/", "/property-type/commercial/page/2/"];

/** Plut uses the same page layout as Home Rwanda, so its reader can be reused. */
export function parsePlut(html: string): Listing[] {
  const available = html
    .split(/(?=<div\b[^>]*class=["'][^"']*\bitem-listing-wrap\b)/i)
    .filter((card, i) => i === 0 || !/status\/sold|sold\s*out|\/status\/rented/i.test(card.split(/<footer\b/i)[0]!))
    .join("")
    // The shared reader expects Home Rwanda addresses
    .replaceAll(`${base}/property/`, "https://www.homerwanda.com/property/");

  // Plut writes "2,900,000 RWF"; the shared reader expects "RWF 2,900,000"
  return parseHomeRwanda(available.replace(/(\d[\d,]*)\s*RWF/g, "RWF $1")).map((l) => ({
    ...l,
    type: businessType(l.title, l.type),
    id: l.id.replace("homerwanda:", "plut:"),
    url: l.url.replace("https://www.homerwanda.com", base),
  }));
}

export async function fetchPlut(): Promise<Listing[]> {
  const found = await Promise.allSettled(
    pages.map(async (page) => {
      const res = await fetch(base + page, { signal: AbortSignal.timeout(8000) });
      return res.ok ? parsePlut(await res.text()) : [];
    }),
  );
  const all = found.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return [...new Map(all.map((l) => [l.url, l])).values()];
}
