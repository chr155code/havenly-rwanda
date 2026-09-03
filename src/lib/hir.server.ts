import type { Listing } from "./listings";

const SOURCES = [
  "https://www.houseinrwanda.com/for-rent",
  "https://www.houseinrwanda.com/for-sale",
  "https://www.houseinrwanda.com/for-rent?page=1",
  "https://www.houseinrwanda.com/for-sale?page=1",
];

const BASE = "https://www.houseinrwanda.com";
const TTL_MS = 15 * 60 * 1000;

let cache: { at: number; data: Listing[] } | null = null;

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const stripTags = (s: string) => decode(s.replace(/<[^>]*>/g, " "));

function parsePrice(raw: string | null): { price: string | null; value: number | null; currency: string | null } {
  if (!raw) return { price: null, value: null, currency: null };
  const m = raw.match(/([\d,.]+)\s*(RWF|USD|\$)/i);
  if (!m) return { price: null, value: null, currency: null };
  const value = Number(m[1]!.replace(/[,\s]/g, "").replace(/\.$/, ""));
  const currency = /usd|\$/i.test(m[2]!) ? "USD" : "RWF";
  return {
    price: `${new Intl.NumberFormat("en-US").format(value)} ${currency}`,
    value: Number.isFinite(value) ? value : null,
    currency,
  };
}

function cityAndArea(location: string | null): { city: string; area: string } {
  if (!location) return { city: "Rwanda", area: "" };
  const parts = location.split(",").map((p) => p.trim()).filter(Boolean);
  let city = parts[0] ?? "Rwanda";
  const area = parts[parts.length - 1] ?? "";
  city = city.replace(/\s*City$/i, "");
  if (/province/i.test(city) && parts[1]) city = parts[1]!.replace(/\s*District$/i, "");
  return { city: city || "Rwanda", area };
}

export function parsePage(html: string): Listing[] {
  const out: Listing[] = [];
  const articles = html.split("<article ").slice(1);

  for (const block of articles) {
    const hrefMatch = block.match(/href="\/property\/(rent|sale)\/([a-z-]+)\/([^"?#]+)"/i);
    if (!hrefMatch) continue;
    const transaction = hrefMatch[1]!.toLowerCase();
    const type = hrefMatch[2]!.toLowerCase();
    const slug = hrefMatch[3]!;
    const url = `${BASE}/property/${transaction}/${type}/${slug}`;
    if (out.some((l) => l.url === url)) continue;

    const altMatch = block.match(/alt="([^"]*?)(?:\s*-\s*Image\s*\d+)?"/i);
    const anchorText = block.match(/<h5[^>]*>\s*<a[^>]*>([^<]+)<\/a>/i);
    const title = altMatch?.[1] ? decode(altMatch[1]) : anchorText?.[1] ? decode(anchorText[1]) : slug.replace(/-/g, " ");

    const imgMatch = block.match(/<img\s+src="([^"]+advert_photos[^"]+)"/i);
    const image = imgMatch?.[1] ? (imgMatch[1]!.startsWith("http") ? imgMatch[1]! : BASE + imgMatch[1]!) : null;

    const priceMatch = block.match(/<span class="badge bg-light text-dark">([\s\S]*?)<\/span>/i);
    const { price, value, currency } = parsePrice(priceMatch ? stripTags(priceMatch[1]!) : null);

    const locMatch = block.match(/fa-map-marker-alt"><\/i>([\s\S]*?)<\/span>/i);
    const location = locMatch ? decode(locMatch[1]!) || null : null;

    const bedMatch = block.match(/Bedrooms:\s*<\/strong>\s*(\d+)/i);
    const bathMatch = block.match(/Bathrooms:\s*<\/strong>\s*(\d+)/i);

    const { city, area } = cityAndArea(location);

    out.push({
      id: slug,
      title,
      url,
      transaction,
      type,
      price,
      priceValue: value,
      currency,
      location,
      bedrooms: bedMatch ? Number(bedMatch[1]) : null,
      bathrooms: bathMatch ? Number(bathMatch[1]) : null,
      image,
      city,
      area,
    });
  }
  return out;
}

/** Fetches the newest adverts from House in Rwanda (cached in memory for 15 minutes). */
export async function fetchLiveListings(): Promise<Listing[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;

  const pages = await Promise.all(
    SOURCES.map(async (src) => {
      try {
        const res = await fetch(src, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; HavenlyRwanda/1.0)" },
        });
        if (!res.ok) return "";
        return await res.text();
      } catch {
        return "";
      }
    }),
  );

  const seen = new Set<string>();
  const data: Listing[] = [];
  for (const html of pages) {
    if (!html) continue;
    for (const listing of parsePage(html)) {
      if (seen.has(listing.id)) continue;
      seen.add(listing.id);
      data.push(listing);
    }
  }

  if (data.length) cache = { at: Date.now(), data };
  return data;
}
