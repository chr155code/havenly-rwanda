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

export function parseTerra(html: string): Listing[] {
  const out: Listing[] = [];
  const seen = new Set<string>();
  for (const match of html.matchAll(/<article\b([^>]*class=["'][^"']*\btu-card\b[^"']*["'][^>]*)>([\s\S]*?)<\/article>/gi)) {
    const attrs = match[1] ?? "";
    const block = match[2] ?? "";
    const attr = (name: string) => attrs.match(new RegExp(`${name}=["']([^"']*)["']`, "i"))?.[1] ?? "";
    const href = block.match(/href=["']([^"']+)["'][^>]*class=["']tu-card-body["']/i)?.[1];
    if (!href) continue;
    let url: URL;
    try { url = new URL(href, "https://marketplace.terra.rw"); } catch { continue; }
    if (url.origin !== "https://marketplace.terra.rw" || !/^\/(?:buy|property\/rent)\/(?:homes|lands)\/\d+$/.test(url.pathname) || url.search || url.hash || seen.has(url.href)) continue;
    const title = text(block.match(/<h3\b[^>]*class=["']tu-card-title["'][^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "");
    if (!title) continue;
    const condition = attr("data-condition");
    if (condition !== "for_sale" && condition !== "for_rent") continue;
    const price = Number(attr("data-price"));
    const priceValue = Number.isFinite(price) && price > 0 ? price : null;
    const rawPrice = text(block.match(/class=["']tu-card-price["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "");
    const currency = /\bUSD\b|\$/i.test(rawPrice) ? "USD" : /\bRWF\b/i.test(rawPrice) ? "RWF" : null;
    const location = text(block.match(/class=["']tu-card-loc["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "");
    const meta = text(block.match(/class=["']tu-card-meta["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "");
    const baths = meta.match(/(\d+)\s*ba\b/i);
    const beds = Number(attr("data-beds"));
    const image = block.match(/<img\b[^>]*src=["'](https:\/\/[^"']+)["']/i)?.[1] ?? null;
    const kind = attr("data-kind");
    seen.add(url.href);
    out.push({ id: `terra:${url.pathname.split("/").filter(Boolean).join(":")}`, url: url.href, title,
      transaction: condition === "for_rent" ? "rent" : "sale", type: kind === "land" ? "land" : /apartment/i.test(title) ? "apartment" : "house",
      price: priceValue === null ? null : `${priceValue} ${currency ?? ""}`, priceValue, currency, location: location || null,
      bedrooms: beds > 0 && Number.isFinite(beds) ? beds : null, bathrooms: baths ? Number(baths[1]) : null, image, ...locationParts(location) });
  }
  return out;
}

export function parseQuickHomes(html: string): Listing[] {
  const listings: Listing[] = [];
  const seen = new Set<string>();
  for (const match of html.matchAll(/<article\b[^>]*class=["'][^"']*\bqinv-card\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/gi)) {
    const block = match[1] ?? "";
    const heading = block.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "";
    const href = heading.match(/href=["']([^"']+)["']/i)?.[1];
    const url = href ? propertyUrl(href, "https://www.quick.rw") : null;
    const title = text(heading);
    const transaction = /qinv-status-sale/.test(block) ? "sale" : /qinv-status-rent/.test(block) ? "rent" : null;
    if (!url || !title || !transaction || seen.has(url)) continue;
    const field = (name: string) => text(block.match(new RegExp(`class=["']${name}["'][^>]*>([\\s\\S]*?)<\\/[^>]+>`, "i"))?.[1] ?? "");
    const rawPrice = field("qinv-price");
    const amount = rawPrice.match(/([\d,.]+)\s*(RWF|FRw|USD|\$)/i);
    const value = amount?.[1] ? Number(amount[1].replace(/,/g, "")) : null;
    const priceValue = value !== null && value > 0 && Number.isFinite(value) ? value : null;
    const currency = amount ? /USD|\$/.test(amount[2] ?? "") ? "USD" : "RWF" : null;
    const location = field("qinv-location").replace(/\s*·\s*/g, ", ");
    const kind = field("qinv-card-type");
    const beds = text(block).match(/(\d+)\s*beds?\b/i);
    const baths = text(block).match(/(\d+)\s*baths?\b/i);
    seen.add(url);
    listings.push({ id: `quick:${new URL(url).pathname.split("/").filter(Boolean).pop()}`, url, title, transaction,
      type: /land|plot/i.test(kind) ? "land" : /apartment|development/i.test(kind) ? "apartment" : "house",
      price: priceValue === null ? null : `${priceValue} ${currency}`, priceValue, currency, location: location || null,
      bedrooms: beds ? Number(beds[1]) : null, bathrooms: baths ? Number(baths[1]) : null,
      image: block.match(/<img\b[^>]*\bsrc=["'](https:\/\/[^"']+)["']/i)?.[1] ?? null, ...locationParts(location) });
  }
  return listings;
}

export function parseNextline(data: unknown): Listing[] {
  if (!data || typeof data !== "object" || !("items" in data) || !Array.isArray(data.items)) return [];
  return data.items.flatMap((item: unknown) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const id = row["id"];
    const transaction = row["listing_type"];
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0 || typeof row["title"] !== "string" ||
      (transaction !== "rent" && transaction !== "sale") || row["status"] !== "active" ||
      row["deleted_at"] || (row["availability_status"] && row["availability_status"] !== "available")) return [];
    const title = text(row["title"]);
    if (!title) return [];
    const priceValue = typeof row["price"] === "number" && Number.isFinite(row["price"]) && row["price"] > 0 ? row["price"] : null;
    const currency = row["currency"] === "USD" || row["currency"] === "RWF" ? row["currency"] : null;
    const location = typeof row["street_address"] === "string" ? text(row["street_address"]) : "";
    const image = row["primary_image"];
    const imageUrl = image && typeof image === "object" && "url" in image && typeof image.url === "string" && image.url.startsWith("https://") ? image.url : null;
    const count = (key: string) => typeof row[key] === "number" && Number.isSafeInteger(row[key]) && row[key] > 0 ? row[key] : null;
    return [{ id: `nextline:${id}`, url: `https://www.nextlinehomes.com/properties/${id}`, title, transaction,
      type: typeof row["property_type"] === "string" ? row["property_type"].toLowerCase() : "house",
      price: priceValue === null ? null : `${priceValue} ${currency ?? ""}`, priceValue, currency, location: location || null,
      bedrooms: count("bedrooms"), bathrooms: count("bathrooms"), image: imageUrl, ...locationParts(location) }];
  });
}

async function fetchNextline(): Promise<Listing[]> {
  const signal = AbortSignal.timeout(15000);
  const listings: Listing[] = [];
  let page = 1;
  let lastPage = 1;
  do {
    const response = await fetch(`https://api.nextlinehomes.com/api/properties?page=${page}`, { signal });
    if (!response.ok) throw new Error(`Nextline Homes returned ${response.status}`);
    const data: unknown = await response.json();
    listings.push(...parseNextline(data));
    if (data && typeof data === "object" && "lastPage" in data && typeof data.lastPage === "number") lastPage = data.lastPage;
    page++;
  } while (page <= lastPage && page <= 20);
  return listings.filter((listing, index) => listings.findIndex((other) => other.url === listing.url) === index);
}

export async function fetchPartnerListings(source: "Ziinga" | "Home Rwanda" | "Terra" | "Nextline Homes" | "Quick Homes Rwanda"): Promise<Listing[]> {
  if (source === "Nextline Homes") {
    const listings = await fetchNextline();
    if (!listings.length) throw new Error("Nextline Homes returned no readable listings");
    return listings;
  }
  const url = source === "Ziinga" ? "https://www.ziinga.rw/houses-for-sale" : source === "Terra" ? "https://marketplace.terra.rw/" : source === "Quick Homes Rwanda" ? "https://www.quick.rw/all-properties/" : "https://www.homerwanda.com/";
  const response = await fetch(url, { signal: AbortSignal.timeout(source === "Quick Homes Rwanda" ? 20000 : 10000), headers: { "User-Agent": "Mozilla/5.0 (compatible; HavenlyRwanda/1.0)" } });
  if (!response.ok) throw new Error(`${source} returned ${response.status}`);
  const html = await response.text();
  const listings = source === "Ziinga" ? parseZiinga(html) : source === "Terra" ? parseTerra(html) : source === "Quick Homes Rwanda" ? parseQuickHomes(html) : parseHomeRwanda(html);
  if (!listings.length) throw new Error(`${source} returned no readable listings`);
  return listings;
}