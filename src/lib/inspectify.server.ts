import type { Listing } from "./listings";
import { businessType } from "./business-type";

const base = "https://kigaliinspectify.com";
const pages = ["/available-listings", "/available-listings?page=2", "/available-listings?page=3", "/"];

const clean = (value: string) =>
  value.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#039;|&#39;/g, "'").replace(/\s+/g, " ").trim();

// Status badges read like "SOLD SALE ACTIVE"
const trailingBadge = /(SOLD|RENTED)\s+(SALE|RENT)\s+ACTIVE$/;

export function parseInspectify(html: string): Listing[] {
  const cards = html.replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, "").split(/(?=<img\b)/i);
  return cards.flatMap((card, i) => {
    const img = card.match(/^<img\b[^>]*>/i)?.[0] ?? "";
    const title = clean(img.match(/\balt="([^"]*)"/i)?.[1] ?? "");
    const path = card.match(/href="(?:https:\/\/kigaliinspectify\.com)?(\/available-listings\/[a-z0-9-]+)"/i)?.[1];
    let src = img.match(/\bsrc="([^"]+)"/i)?.[1] ?? "";
    if (src.startsWith("/")) src = base + src;
    if (!title || !path || !src.includes("/storage/properties/")) return [];

    const words = clean(card);
    // The badge may sit just before the photo or just after it
    if (trailingBadge.test(clean(cards[i - 1] ?? "")) || /\b(SOLD|RENTED)\b/.test(words.replace(trailingBadge, "").replace(title, ""))) return [];

    const price = words.match(/([\d,]+)\s*(RWF|USD)\b/);
    const priceValue = price ? Number(price[1]!.replace(/,/g, "")) : null;
    // The title often names the neighbourhood: "House for Rent in Kibagabaga"
    const place = words.replace(title, "").match(/\b([A-Z][a-z]+),\s*Kigali\b/)?.[1]
      ?? title.match(/\bin\s+(?!Kigali|Rwanda)([A-Z][a-z]+)/)?.[1] ?? "";
    const beds = words.match(/(\d+)\s*Bedrooms?\b/i);
    const baths = words.match(/(\d+)\s*Bathrooms?\b/i);
    const kind = /apartment/i.test(title) ? "apartment" : /house|villa|home|mansion/i.test(title) ? "house" : /plot|land|farm/i.test(title) ? "land" : /building/i.test(title) ? "building" : "house";

    return [{
      id: `inspectify:${path.split("/").pop()}`,
      url: base + path,
      title,
      transaction: /\bRENT\b|for rent/i.test(words) && !/for sale/i.test(title) ? "rent" : "sale",
      type: businessType(title, kind),
      price: priceValue ? `${priceValue} ${price![2]}` : null,
      priceValue,
      currency: price?.[2] ?? null,
      location: place ? `${place}, Kigali` : "Kigali",
      bedrooms: beds ? Number(beds[1]) : null,
      bathrooms: baths ? Number(baths[1]) : null,
      image: src,
      city: "Kigali",
      area: place,
    }];
  });
}

export async function fetchInspectify(): Promise<Listing[]> {
  const found = await Promise.allSettled(
    pages.map(async (page) => {
      const res = await fetch(base + page, { signal: AbortSignal.timeout(8000) });
      return res.ok ? parseInspectify(await res.text()) : [];
    }),
  );
  const all = found.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return [...new Map(all.map((l) => [l.url, l])).values()];
}
