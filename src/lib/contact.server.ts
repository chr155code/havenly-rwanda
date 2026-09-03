export type OwnerContact = {
  name: string | null;
  phones: string[];
  emails: string[];
  profileUrl: string | null;
  profileName: string | null;
};

const BASE = "https://www.houseinrwanda.com";
const TTL_MS = 6 * 60 * 60 * 1000;

const cache = new Map<string, { at: number; data: OwnerContact }>();

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const strip = (s: string) => decode(s.replace(/<[^>]*>/g, " "));

function parseContact(html: string): OwnerContact {
  const start = html.indexOf("Contact details");
  const section = start === -1 ? html : html.slice(start, start + 4000);

  const nameMatch = section.match(/Contact name:\s*<\/strong>\s*([^<]+)/i);
  const name = nameMatch?.[1] ? decode(nameMatch[1]) : null;

  const phones = Array.from(
    new Set(
      Array.from(section.matchAll(/href="tel:([^"]+)"/gi))
        .map((m) => decodeURIComponent(m[1]!).replace(/\s+/g, ""))
        .filter(Boolean),
    ),
  );

  const emails = Array.from(
    new Set(
      Array.from(section.matchAll(/Email address(?:\s*\d)?:\s*<\/strong>\s*([^<\s]+@[^<\s]+)/gi)).map((m) =>
        strip(m[1]!),
      ),
    ),
  );

  const profileMatch = html.match(/href="(?:https:\/\/www\.houseinrwanda\.com)?(\/advertiser\/(?!\d)[a-z0-9-]+)"/i);
  const slug = profileMatch?.[1] ?? null;
  const profileUrl = slug && slug !== "/advertiser/apartments-rent" ? BASE + slug : null;
  const profileName = profileUrl
    ? slug!
        .replace("/advertiser/", "")
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  return { name, phones, emails, profileUrl, profileName };
}

/** Fetches the advertiser contact details for a House in Rwanda advert (cached 6h). */
export async function fetchOwnerContact(url: string): Promise<OwnerContact> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data;

  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; HavenlyRwanda/1.0)" },
  });
  if (!res.ok) throw new Error("Could not load contact details");
  const data = parseContact(await res.text());
  cache.set(url, { at: Date.now(), data });
  return data;
}
