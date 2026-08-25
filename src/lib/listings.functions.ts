import { createServerFn } from "@tanstack/react-start";
import seed from "@/data/listings.json";
import type { Listing } from "./listings";

/**
 * Returns the freshest House in Rwanda adverts merged on top of the stored dataset.
 * Newly published adverts appear first; the stored dataset is the fallback.
 */
export const getListings = createServerFn({ method: "GET" }).handler(async () => {
  const stored = seed as Listing[];
  let live: Listing[] = [];
  try {
    const { fetchLiveListings } = await import("./hir.server");
    live = await fetchLiveListings();
  } catch {
    live = [];
  }

  const seen = new Set<string>();
  const merged: Listing[] = [];
  for (const listing of [...live, ...stored]) {
    if (seen.has(listing.id)) continue;
    seen.add(listing.id);
    merged.push(listing);
  }

  return { listings: merged, liveCount: live.length, updatedAt: new Date().toISOString() };
});
