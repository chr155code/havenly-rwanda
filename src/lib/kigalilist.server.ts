import { businessType } from "./business-type";
import type { Listing } from "./listings";

const base = "https://kigalilist.com";
const pages = ["/", "/listings"];

const clean = (value: string) =>
  value.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();

export function parseKigaliList(html: string): Listing[] {
  // Each advert card starts at its photo, which carries the title
  return html.replace(/<!--[\s\S]*?-->/g, "").split(/(?=<img\b)/i).flatMap((card) => {
    const img = card.match(/^<img\b[^>]*>/i)?.[0] ?? "";
    const title = clean(img.match(/\balt="([^"]*)"/i)?.[1] ?? "");
    const path = card.match(/href="(?:https:\/\/kigalilist\.com)?(\/listing\/[^"?#]+)"/i)?.[1];
    if (!title || !path) return [];
    const words = clean(card);
    if (/\bSold\b|\bRented\b/.test(words.replace(title, ""))) return [];

    const price = words.match(/([\d,]+)\s*RWF|\$\s?([\d,]+)/);
    const priceValue = price ? Number((price[1] ?? price[2])!.replace(/,/g, "")) : null;
    const currency = price ? (price[1] ? "RWF" : "USD") : null;
    const beds = words.match(/(\d+) Beds?\b/);
    const baths = words.match(/(\d+) Baths?\b/);
    const area = words.slice(words.lastIndexOf(title) + title.length).match(/^\s*([A-Za-z][A-Za-z ]{2,25}?)\s+(?:\d|--)/)?.[1] ?? "";
    let src = img.match(/\bsrc="([^"]+)"/i)?.[1]?.replace(/&amp;/g, "&") ?? "";
    if (src.startsWith("/")) src = base + src;

    return [{
      id: `kigalilist:${path.split("/").pop()}`,
      url: base + path,
      title,
      transaction: /For Rent/i.test(words) ? "rent" : "sale",
      type: businessType(title, /apartment/i.test(title) ? "apartment" : /house|villa/i.test(title) ? "house" : /plot|land/i.test(title) ? "land" : /office/i.test(title) ? "office" : "house"),
      price: priceValue ? `${priceValue} ${currency}` : null,
      priceValue,
      currency,
      location: area ? `${area}, Kigali` : "Kigali",
      bedrooms: beds ? Number(beds[1]) : null,
      bathrooms: baths ? Number(baths[1]) : null,
      image: src.startsWith("https://") ? src : null,
      city: "Kigali",
      area,
    }];
  });
}

export async function fetchKigaliList(): Promise<Listing[]> {
  const found = await Promise.allSettled(
    pages.map(async (page) => {
      const res = await fetch(base + page, { signal: AbortSignal.timeout(8000) });
      return res.ok ? parseKigaliList(await res.text()) : [];
    }),
  );
  const all = found.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return [...new Map(all.map((l) => [l.url, l])).values()];
}
