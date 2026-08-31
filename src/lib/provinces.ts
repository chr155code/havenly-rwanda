import type { Listing } from "./listings";

export const provinces = ["Kigali City", "Northern", "Southern", "Eastern", "Western"] as const;
export type Province = (typeof provinces)[number];

const DISTRICTS: Record<Province, string[]> = {
  "Kigali City": ["Kigali", "Gasabo", "Kicukiro", "Nyarugenge"],
  Northern: ["Musanze", "Burera", "Gakenke", "Gicumbi", "Rulindo"],
  Southern: ["Huye", "Gisagara", "Kamonyi", "Muhanga", "Nyamagabe", "Nyanza", "Nyaruguru", "Ruhango"],
  Eastern: ["Bugesera", "Gatsibo", "Kayonza", "Kirehe", "Ngoma", "Nyagatare", "Rwamagana"],
  Western: ["Rubavu", "Karongi", "Ngororero", "Nyabihu", "Nyamasheke", "Rusizi", "Rutsiro"],
};

const LOOKUP = new Map<string, Province>();
for (const p of provinces) {
  for (const d of DISTRICTS[p]) LOOKUP.set(d.toLowerCase(), p);
}

/** Resolves the province of a listing from its city/district or full location string. */
export function provinceOf(l: Pick<Listing, "city" | "location">): Province | null {
  const direct = LOOKUP.get((l.city ?? "").toLowerCase().trim());
  if (direct) return direct;
  const loc = (l.location ?? "").toLowerCase();
  for (const [district, province] of LOOKUP) {
    if (loc.includes(district)) return province;
  }
  if (/kigali/i.test(loc)) return "Kigali City";
  if (/north/i.test(loc)) return "Northern";
  if (/south/i.test(loc)) return "Southern";
  if (/east/i.test(loc)) return "Eastern";
  if (/west/i.test(loc)) return "Western";
  return null;
}

/** Districts present in the given listings for a province, with counts, sorted by count. */
export function districtsInProvince(source: Listing[], province: string) {
  const counts = new Map<string, number>();
  for (const l of source) {
    if (provinceOf(l) !== province) continue;
    counts.set(l.city, (counts.get(l.city) ?? 0) + 1);
  }
  return Array.from(counts, ([city, count]) => ({ city, count })).sort((a, b) => b.count - a.count);
}
