import raw from "@/data/listings.json";
import { provinceOf } from "./provinces";

export type Listing = {
  id: string;
  title: string;
  url: string;
  transaction: string;
  type: string;
  price: string | null;
  priceValue: number | null;
  currency: string | null;
  location: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  image: string | null;
  city: string;
  area: string;
};

export const listings = raw as Listing[];

export const cities = Array.from(new Set(listings.map((l) => l.city))).sort();
export const propertyTypes = Array.from(new Set(listings.map((l) => l.type))).sort();

export type Filters = {
  deal?: string | undefined; // rent | sale
  province?: string | undefined;
  city?: string | undefined;
  type?: string | undefined;
  beds?: number | undefined;
  min?: number | undefined;
  max?: number | undefined;
};

const isRent = (l: Listing) => l.transaction.includes("rent");

export function filterListings(f: Filters, source: Listing[] = listings): Listing[] {
  const isLand = (type?: string) => /land|plot/i.test(type ?? "");
  // Land is only offered for sale
  const deal = isLand(f.type) ? "sale" : f.deal;
  return source
    .filter((l) => !(isLand(l.type) && isRent(l)))
    .filter((l) => (deal === "rent" ? isRent(l) : deal === "sale" ? !isRent(l) : true))
    .filter((l) => (f.province ? provinceOf(l) === f.province : true))
    .filter((l) => (f.city ? l.city === f.city : true))
    .filter((l) => (f.type ? l.type === f.type : true))
    .filter((l) => (f.beds ? (l.bedrooms ?? 0) >= f.beds : true))
    // Budgets are in francs, so dollar prices cannot be compared with them
    .filter((l) => (f.min || f.max ? l.currency !== "USD" : true))
    .filter((l) => (f.min ? (l.priceValue ?? 0) >= f.min : true))
    .filter((l) => (f.max ? (l.priceValue ?? 0) <= f.max : true))
    .sort((a, b) => (a.priceValue ?? 0) - (b.priceValue ?? 0));
}

export function formatPrice(l: Listing) {
  if (!l.priceValue) return "Price on request";
  const amount = new Intl.NumberFormat("en-US").format(l.priceValue);
  const unit = l.currency === "USD" ? "USD" : "RWF";
  return `${amount} ${unit}${isRent(l) ? " / month" : ""}`;
}

export type Budget = { label: string; min: number | undefined; max: number | undefined };

export const rentBudgets: Budget[] = [
  { label: "Any price", min: undefined, max: undefined },
  { label: "Under 500K / mo", min: undefined, max: 500_000 },
  { label: "500K – 1M / mo", min: 500_000, max: 1_000_000 },
  { label: "1M – 2M / mo", min: 1_000_000, max: 2_000_000 },
  { label: "2M – 5M / mo", min: 2_000_000, max: 5_000_000 },
  { label: "Above 5M / mo", min: 5_000_000, max: undefined },
];

export const saleBudgets: Budget[] = [
  { label: "Any price", min: undefined, max: undefined },
  { label: "Under 100M", min: undefined, max: 100_000_000 },
  { label: "100M – 250M", min: 100_000_000, max: 250_000_000 },
  { label: "250M – 500M", min: 250_000_000, max: 500_000_000 },
  { label: "Above 500M", min: 500_000_000, max: undefined },
];
