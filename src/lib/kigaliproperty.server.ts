import { businessType } from "./business-type";
import type { Listing } from "./listings";

const base = "https://www.kigaliproperty.com";
const pages = ["/", "/?page=2", "/?page=3"];

const clean = (value: string) =>
  value.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();

export function parseKigaliProperty(html: string): Listing[] {
  // Each advert card starts at its photo, which carries the title
  return html.replace(/<!--[\s\S]*?-->/g, "").split(/(?=<img\b)/i).flatMap((card) => {
    const img = card.match(/^<img\b[^>]*>/i)?.[0] ?? "";
    const title = clean(img.match(/\balt="([^"]*)"/i)?.[1] ?? "");
    const path = card.match(/href="(?:https:\/\/(?:www\.)?kigaliproperty\.com)?(\/property\/[^"?#]+)"/i)?.[1];
    const src = img.match(/\bsrc="([^"]+)"/i)?.[1] ?? "";
    // The site shows no status, so only titles that say sold or rented can be skipped
    if (!title || !path || !src.startsWith("https://res.cloudinary.com/") || /\bsold\b|\brented\b/i.test(title)) return [];

    const words = clean(card);
    const after = words.slice(words.lastIndexOf(title) + title.length);
    const price = after.match(/([\d,]+)\s*(RWF|USD)/);
    const priceValue = price ? Number(price[1]!.replace(/,/g, "")) : null;
    const beds = after.match(/(\d+) Beds?/);
    const baths = after.match(/(\d+) Baths?/);
    const area = after.match(/(?:Baths?|Residential|Industrial|Commercial)\s+([A-Za-z][A-Za-z ]{2,30}?)\s*$/)?.[1] ?? "";

    return [{
      id: `kigaliproperty:${path.split("/").pop()}`,
      url: base + path,
      title,
      transaction: /rent/i.test(title) ? "rent" : "sale",
      type: businessType(title, /apartment|studio/i.test(title) ? "apartment" : /house|home|villa/i.test(title) ? "house" : /plot|land/i.test(title) ? "land" : "house"),
      price: price ? `${priceValue} ${price[2]}` : null,
      priceValue,
      currency: price?.[2] ?? null,
      location: area ? `${area}, Kigali` : "Kigali",
      bedrooms: beds ? Number(beds[1]) : null,
      bathrooms: baths ? Number(baths[1]) : null,
      image: src.replace(/&amp;/g, "&"),
      city: "Kigali",
      area,
    }];
  });
}

export async function fetchKigaliProperty(): Promise<Listing[]> {
  const found = await Promise.allSettled(
    pages.map(async (page) => {
      const res = await fetch(base + page, { signal: AbortSignal.timeout(8000) });
      return res.ok ? parseKigaliProperty(await res.text()) : [];
    }),
  );
  const all = found.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return [...new Map(all.map((l) => [l.url, l])).values()];
}
