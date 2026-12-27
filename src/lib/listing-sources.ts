export const listingSources = [
  { name: "House in Rwanda", host: "www.houseinrwanda.com", url: "https://www.houseinrwanda.com/" },
  { name: "Ziinga", host: "www.ziinga.rw", url: "https://www.ziinga.rw/" },
  { name: "Home Rwanda", host: "www.homerwanda.com", url: "https://www.homerwanda.com/" },
  { name: "Terra", host: "marketplace.terra.rw", url: "https://www.terra.rw/" },
  { name: "Nextline Homes", host: "www.nextlinehomes.com", url: "https://www.nextlinehomes.com/" },
  { name: "Quick Homes Rwanda", host: "www.quick.rw", url: "https://www.quick.rw/" },
  { name: "Kigali Rent", host: "kigalirent.com", url: "https://kigalirent.com/" },
  { name: "Plut Properties", host: "plutproperties.com", url: "https://plutproperties.com/" },
  { name: "Kigali Property", host: "www.kigaliproperty.com", url: "https://www.kigaliproperty.com/" },
  { name: "KigaliList", host: "kigalilist.com", url: "https://kigalilist.com/" },
  { name: "Kigali Inspectify", host: "kigaliinspectify.com", url: "https://kigaliinspectify.com/" },
] as const;

export function sourceOf(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host === "terra.rw") return listingSources.find((source) => source.name === "Terra") ?? null;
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