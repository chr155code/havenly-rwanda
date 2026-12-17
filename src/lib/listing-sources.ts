export const listingSources = [
  { name: "House in Rwanda", host: "www.houseinrwanda.com", url: "https://www.houseinrwanda.com/" },
  { name: "Ziinga", host: "www.ziinga.rw", url: "https://www.ziinga.rw/" },
  { name: "Home Rwanda", host: "www.homerwanda.com", url: "https://www.homerwanda.com/" },
] as const;

export function sourceOf(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return listingSources.find((source) => source.host.replace(/^www\./, "") === host) ?? null;
  } catch {
    return null;
  }
}

export function coveredBySavedChecker(url: string) {
  return sourceOf(url)?.name === "House in Rwanda";
}

/** Keep the existing House in Rwanda IDs; other sources have their own namespace. */
export function mergeListings<T extends { url: string }>(...groups: T[][]): T[] {
  const seen = new Set<string>();
  return groups.flat().filter((listing) => {
    if (seen.has(listing.url)) return false;
    seen.add(listing.url);
    return true;
  });
}