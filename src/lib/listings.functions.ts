import { createServerFn } from "@tanstack/react-start";
import seed from "@/data/listings.json";
import type { Listing } from "./listings";
import { listingSources, mergeListings, sourceOf } from "./listing-sources";

/**
 * Combines current adverts from the property websites.
 * The existing House in Rwanda dataset remains its fallback when that source fails.
 */
export const getListings = createServerFn({ method: "GET" }).handler(async () => {
  const stored = seed as Listing[];
  const { fetchLiveListings } = await import("./hir.server");
  const { fetchPartnerListings } = await import("./partner-listings.server");
  const existing = await Promise.allSettled([
    fetchLiveListings(), fetchPartnerListings("Ziinga"), fetchPartnerListings("Home Rwanda"),
    fetchPartnerListings("Terra"),
  ]);
  const additions = await Promise.allSettled([
    fetchPartnerListings("Nextline Homes"), fetchPartnerListings("Quick Homes Rwanda"),
  ]);
  const { fetchKigaliRent } = await import("./kigalirent.server");
  const kigaliRent = await Promise.allSettled([fetchKigaliRent()]);
  const { fetchPlut } = await import("./plut.server");
  const plut = await Promise.allSettled([fetchPlut()]);
  const { fetchKigaliProperty } = await import("./kigaliproperty.server");
  const kigaliProperty = await Promise.allSettled([fetchKigaliProperty()]);
  const { fetchKigaliList } = await import("./kigalilist.server");
  const kigaliList = await Promise.allSettled([fetchKigaliList()]);
  const { fetchInspectify } = await import("./inspectify.server");
  const inspectify = await Promise.allSettled([fetchInspectify()]);
  const responses = [...existing, ...additions, ...kigaliRent, ...plut, ...kigaliProperty, ...kigaliList, ...inspectify];
  const groups = responses.map((response) => response.status === "fulfilled" ? response.value : []);
  const live = groups.flat();
  // One name per kind of property, whatever each website calls it
  const merged = mergeListings(live, stored).map((listing) => {
    const type = listing.type.trim().toLowerCase();
    // Lease rights and shop units are not a whole building, even if the title names one
    if (/\bleasehold agreements?\b|\bshops? (in|for)\b/i.test(listing.title)) {
      return { ...listing, type: "commerce" };
    }
    // A whole building is often filed as a house or commerce; plots stay as land
    if (type !== "land" && !/\b(plot|land)\b/i.test(listing.title) &&
        /\bbuildings?\b/i.test(listing.title) &&
        // An office or flat inside a building is not a whole building
        !/\b(in|inside) (a |the )?(\w+ )?building\b|\bbuilding (materials?|permit|project)\b/i.test(listing.title)) {
      return { ...listing, type: "building" };
    }
    if (type === "villa" || /single[\s_-]*family/.test(type)) return { ...listing, type: "house" };
    if (type === "commercial") return { ...listing, type: "commerce" };
    return { ...listing, type };
  });
  const sources = listingSources.map((source, index) => ({
    name: source.name, url: source.url,
    count: merged.filter((listing) => sourceOf(listing.url)?.name === source.name).length,
    available: (groups[index]?.length ?? 0) > 0,
  }));
  return { listings: merged, sources, liveCount: live.length, updatedAt: new Date().toISOString() };
});
