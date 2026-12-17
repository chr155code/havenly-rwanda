import type { Listing } from "./listings";

const text = (value: string) => value.replace(/<[^>]*>/g, " ")
  .replace(/&amp;/g, "&").replace(/&#039;|&apos;/g, "'")
  .replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

function locationParts(location: string) {
  const parts = location.split(",").map((part) => part.trim()).filter(Boolean);
  const districts = /^(Gasabo|Kicukiro|Nyarugenge|Musanze|Burera|Gakenke|Gicumbi|Rulindo|Huye|Gisagara|Kamonyi|Muhanga|Nyamagabe|Nyanza|Nyaruguru|Ruhango|Bugesera|Gatsibo|Kayonza|Kirehe|Ngoma|Nyagatare|Rwamagana|Rubavu|Karongi|Ngororero|Nyabihu|Nyamasheke|Rusizi|Rutsiro)$/i;
  return { city: parts.find((part) => districts.test(part)) ?? (parts.some((part) => /kigali/i.test(part)) ? "Kigali" : parts[0] ?? "Rwanda"), area: parts[0] ?? "" };
}

function propertyUrl(path: string, base: string): string | null {
  try {
    const url = new URL(path, base);
    return url.origin === base && /^\/property\/[^/]+\/?$/.test(url.pathname) && !url.search && !url.hash ? url.href : null;
  } catch { return null; }
}

export function parseZiinga(html: string): Listing[] {
  const match = html.match(/<script\b[^>]*id=["']property-catalogue["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!match?.[1]) return [];
  let catalogue: { items?: unknown };
  try { catalogue = JSON.parse(match[1]); } catch { return []; }
  if (!Array.isArray(catalogue?.items)) return [];
  return catalogue.items.flatMap((item: unknown) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row["path"] !== "string" || typeof row["title"] !== "string" || typeof row["rent"] !== "boolean") return [];
    const url = propertyUrl(row["path"], "https://www.ziinga.rw");
    if (!url) return [];
    const title = text(row["title"]);
    const location = typeof row["location"] === "string" ? text(row["location"]) : "";
    const priceValue = typeof row["price"] === "number" && Number.isFinite(row["price"]) && row["price"] > 0 ? row["price"] : null;
    const bedrooms = title.match(/(\d+)[\s-]*(?:bedroom|bed)\b/i);
    return [{ id: `ziinga:${new URL(url).pathname.split("/").filter(Boolean).pop()}`, url, title,
      transaction: row["rent"] ? "rent" : "sale", type: typeof row["type"] === "string" ? row["type"].toLowerCase() : "house",
      price: priceValue === null ? null : `${priceValue} RWF`, priceValue, currency: "RWF", location: location || null,
      bedrooms: bedrooms ? Number(bedrooms[1]) : null, bathrooms: null,
      image: typeof row["image"] === "string" && row["image"].startsWith("https://") ? row["image"] : null,
      ...locationParts(location) }];
  });
}

export function parseHomeRwanda(html: string): Listing[] {
  const listings: Listing[] = [];
  const seen = new Set<string>();
  for (const block of html.split(/<div\b[^>]*class=["'][^"']*\bitem-listing-wrap\b[^"']*["'][^>]*>/i).slice(1)) {
    const heading = block.match(/<h2\b[^>]*class=["'][^"']*\bitem-title\b[^"']*["'][^>]*>([\s\S]*?)<\/h2>/i)?.[1];
    const link = heading?.match(/href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!link?.[1] || !link[2]) continue;
    const url = propertyUrl(link[1], "https://www.homerwanda.com");
    if (!url || seen.has(url)) continue;
    const title = text(link[2]);
    const transaction = /\/status\/for-rent\//i.test(block) ? "rent" : /\/status\/for-sale\//i.test(block) ? "sale" : /\brent\b/i.test(title) ? "rent" : /\bsale\b/i.test(title) ? "sale" : null;
    if (!transaction) continue;
    const rawPrice = text(block.match(/<li\b[^>]*class=["']item-price["'][^>]*>([\s\S]*?)<\/li>/i)?.[1] ?? "");
    const amount = rawPrice.match(/(FRw|RWF|USD|\$)\s*([\d,.]+)/i);
    const value = amount?.[2] ? Number(amount[2].replace(/,/g, "")) : null;
    const priceValue = value !== null && Number.isFinite(value) && value > 0 ? value : null;
    const currency = amount ? /USD|\$/i.test(amount[1] ?? "") ? "USD" : "RWF" : null;
    const location = text(block.match(/<address\b[^>]*>([\s\S]*?)<\/address>/i)?.[1] ?? "");
    const figure = (name: string) => {
      const section = block.match(new RegExp(`<li\\b[^>]*class=["']${name}["'][^>]*>([\\s\\S]*?)<\\/li>`, "i"))?.[1];
      const n = section?.match(/class=["']hz-figure["'][^>]*>\s*(\d+)/i)?.[1];
      return n ? Number(n) : null;
    };
    const image = block.match(/<img\b[^>]*\bsrc=["'](https:\/\/[^"']+)["']/i)?.[1] ?? null;
    const type = /\b(?:land|plot)\b/i.test(title) ? "land" : /\b(?:apartment|condominium)\b/i.test(title) ? "apartment" : /\bhouse\b/i.test(title) ? "house" : text(block.match(/<li class=["']h-type["']>([\s\S]*?)<\/li>/i)?.[1] ?? "house").toLowerCase();
    seen.add(url);
    listings.push({ id: `homerwanda:${new URL(url).pathname.split("/").filter(Boolean).pop()}`, url, title, transaction, type,
      price: priceValue === null ? null : `${priceValue} ${currency}`, priceValue, currency, location: location || null,
      bedrooms: figure("h-beds"), bathrooms: figure("h-baths"), image, ...locationParts(location) });
  }
  return listings;
}

export async function fetchPartnerListings(source: "Ziinga" | "Home Rwanda"): Promise<Listing[]> {
  const url = source === "Ziinga" ? "https://www.ziinga.rw/houses-for-sale" : "https://www.homerwanda.com/";
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { "User-Agent": "Mozilla/5.0 (compatible; HavenlyRwanda/1.0)" } });
  if (!response.ok) throw new Error(`${source} returned ${response.status}`);
  const html = await response.text();
  const listings = source === "Ziinga" ? parseZiinga(html) : parseHomeRwanda(html);
  if (!listings.length) throw new Error(`${source} returned no readable listings`);
  return listings;
}