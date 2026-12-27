import { businessType } from "./business-type";
import type { Listing } from "./listings";

const base = "https://kigalirent.com";
const pages = ["/", "/rentals", "/properties"];

const clean = (value: string) =>
  value.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();

/** Keeps only adverts marked "Available". Rented, reserved, sold and unmarked ones are left out. */
export function parseKigaliRent(html: string): Listing[] {
  // Each advert card starts at its photo, which carries the title
  const cards = html.replace(/<!--[\s\S]*?-->/g, "").split(/(?=<img\b)/i);
  return cards.flatMap((card) => {
    const img = card.match(/^<img\b[^>]*>/i)?.[0] ?? "";
    const title = clean(img.match(/\balt="([^"]*)"/i)?.[1] ?? "");
    const path = card.match(/href="(?:https:\/\/kigalirent\.com)?(\/properties\/[a-z0-9-]+)"/i)?.[1];
    const words = clean(card);
    if (!title || !path || !/Available/.test(words) || /Rented|Reserved|Sold/.test(words.replace(title, ""))) return [];

    // The last amount on the card is the current price when it was reduced
    const amounts = [...words.matchAll(/\$\s?([\d,]+)/g)].map((m) => Number(m[1]!.replace(/,/g, "")));
    const after = words.slice(words.lastIndexOf(title) + title.length);
    const current = [...after.matchAll(/\$\s?([\d,]+)/g)].map((m) => Number(m[1]!.replace(/,/g, "")));
    const priceValue = current.at(-1) ?? amounts.at(-1) ?? null;
    const place = after.match(/^\s*([A-Za-z ]+), (Gasabo|Kicukiro|Nyarugenge)/);
    const src = img.match(/\bsrc="([^"]+)"/i)?.[1] ?? "";
    const beds = after.match(/(\d+) Beds?/);
    const baths = after.match(/(\d+) Baths?/);

    return [{
      id: `kigalirent:${path.split("/").pop()}`,
      url: base + path,
      title,
      transaction: /for sale/i.test(title) ? "sale" : "rent",
      type: businessType(title, /plot|land/i.test(title) && !/house|apartment|villa/i.test(title) ? "land" : /apartment/i.test(title) ? "apartment" : "house"),
      price: priceValue ? `${priceValue} USD` : null,
      priceValue,
      currency: "USD",
      location: place ? `${place[1]!.trim()}, ${place[2]}` : "Kigali",
      bedrooms: beds ? Number(beds[1]) : null,
      bathrooms: baths ? Number(baths[1]) : null,
      image: src.startsWith("https://res.cloudinary.com/") ? src.replace(/&amp;/g, "&") : null,
      city: place?.[2] ?? "Kigali",
      area: place?.[1]?.trim() ?? "",
    }];
  });
}

export async function fetchKigaliRent(): Promise<Listing[]> {
  const found = await Promise.allSettled(
    pages.map(async (page) => {
      const res = await fetch(base + page, { signal: AbortSignal.timeout(8000) });
      return res.ok ? parseKigaliRent(await res.text()) : [];
    }),
  );
  const all = found.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return [...new Map(all.map((l) => [l.url, l])).values()];
}
