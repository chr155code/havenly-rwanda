import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, RefreshCw, Home, Search, Building2, Trees, Briefcase, Store, Warehouse, Building } from "lucide-react";
import { ListingCard } from "@/components/ListingCard";
import {
  filterListings,
  rentBudgets,
  saleBudgets,
  type Filters,
  type Listing,
} from "@/lib/listings";
import { provinces, districtsInProvince } from "@/lib/provinces";
import { getListings } from "@/lib/listings.functions";
import logoImg from "@/assets/havenly_logo.png";
import { AuthNav } from "@/components/AuthNav";

const listingsQuery = queryOptions({
  queryKey: ["listings"],
  queryFn: () => getListings(),
  staleTime: 5 * 60 * 1000,
  refetchOnWindowFocus: true,
});

export const Route = createFileRoute("/listings")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(listingsQuery);
  },
  // Show this as soon as a search starts, and long enough to be read
  pendingMs: 0,
  pendingMinMs: 500,
  pendingComponent: LoadingListings,
  errorComponent: ({ error }) => (
    <div role="alert" className="p-10 text-center text-sm text-muted-foreground">
      {error instanceof Error ? error.message : "Could not load properties. Please try again."}
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-10 text-center text-sm text-muted-foreground">There is no match to your search</div>
  ),
  validateSearch: (search: Record<string, unknown>): Filters => ({
    deal: typeof search["deal"] === "string" ? search["deal"] : undefined,
    province: typeof search["province"] === "string" ? search["province"] : undefined,
    city: typeof search["city"] === "string" ? search["city"] : undefined,
    type: typeof search["type"] === "string" ? search["type"] : undefined,
    beds: search["beds"] ? Number(search["beds"]) : undefined,
    min: search["min"] ? Number(search["min"]) : undefined,
    max: search["max"] ? Number(search["max"]) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Matching Properties in Rwanda — Havenly" },
      {
        name: "description",
        content:
          "Compare matching houses, apartments and land from House in Rwanda, Ziinga, Home Rwanda, Terra, Nextline Homes and Quick Homes Rwanda, with links to their original adverts.",
      },
      { property: "og:title", content: "Matching Properties in Rwanda — Havenly" },
      {
        property: "og:description",
        content: "Browse Rwandan rentals and properties for sale filtered by city, type, bedrooms and budget.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Listings,
});

const selectClass =
  "rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-card-foreground outline-none focus:border-primary";

// A magnifying glass searching along a street of houses
// The picture and words follow what the person chose
const loadingLooks = [
  { match: /apartment/i, Icon: Building2, words: "apartments" },
  { match: /land|plot/i, Icon: Trees, words: "land" },
  { match: /office/i, Icon: Briefcase, words: "offices" },
  { match: /commerc/i, Icon: Store, words: "commercial spaces" },
  { match: /warehouse/i, Icon: Warehouse, words: "warehouses" },
  { match: /building/i, Icon: Building, words: "buildings" },
  { match: /house/i, Icon: Home, words: "houses" },
];

function LoadingListings() {
  const { type, deal, province } = Route.useSearch();
  const look = loadingLooks.find((l) => l.match.test(type ?? ""));
  const Icon = look?.Icon ?? Home;
  const forSale = deal === "sale" || /land|plot/i.test(type ?? "");
  const action = forSale ? " for sale" : deal === "rent" ? " to rent" : "";
  const place = province ? ` in ${province}` : " across Rwanda";
  return (
    <main role="status" className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-5 text-center">
      <style>{`
        @keyframes house-search { 0%,100% { transform: translateX(0) } 50% { transform: translateX(13rem) } }
        @keyframes house-hop { 0%,30%,100% { transform: translateY(0) } 15% { transform: translateY(-10px) } }
        @media (prefers-reduced-motion: reduce) { .house-anim { animation: none !important } }
      `}</style>
      <div className="relative w-72 pt-6">
        <div className="flex items-end justify-between px-2">
          {[0, 1, 2, 3].map((i) => (
            <Icon
              key={i}
              className="house-anim h-14 w-14 text-primary"
              style={{ animation: `house-hop 2.4s ease-in-out ${i * 0.4}s infinite` }}
            />
          ))}
        </div>
        <Search
          className="house-anim absolute left-1 top-4 h-16 w-16 text-foreground drop-shadow-lg"
          style={{ animation: "house-search 3.2s ease-in-out infinite" }}
        />
      </div>
      <p className="font-display text-2xl font-bold text-foreground">Looking for {look?.words ?? "properties"}{action}…</p>
      <p className="text-sm text-muted-foreground">Checking property websites{place}.</p>
    </main>
  );
}

function Listings() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data, isFetching, refetch } = useSuspenseQuery(listingsQuery);
  const all = data.listings as Listing[];
  const province = search["province"];
  const districts = province ? districtsInProvince(all, province) : [];
  const propertyTypes = Array.from(new Set(all.map((l) => l.type))).sort();
  const hasBedrooms = /^(apartment|house)$/i.test(search["type"] ?? "");
  const filters = hasBedrooms ? search : { ...search, beds: undefined };
  const priced = filterListings(filters, all).filter((l) => l.priceValue);
  // A budget can't be applied to a property with no price, so these ignore it
  const onRequest = filterListings({ ...filters, min: undefined, max: undefined }, all).filter((l) => !l.priceValue);
  const total = priced.length + onRequest.length;
  const isLand = /land|plot/i.test(search["type"] ?? "");
  const budgets = isLand || search["deal"] === "sale" ? saleBudgets : rentBudgets;

  const update = (patch: Partial<Filters>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }) });

  const budgetIndex = budgets.findIndex((b) => b.min === search["min"] && b.max === search["max"]);

  return (
    <main className="min-h-screen bg-background">
      <header className="bg-header">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2 text-sm font-medium text-foreground/80 hover:text-primary">
            <ArrowLeft className="h-4 w-4" />
            New search
          </Link>
          <span className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
            <img src={logoImg} alt="Havenly Rwanda logo" width={48} height={48} className="h-12 w-12" />
            Havenly <span className="text-primary">Rwanda</span>
          </span>
          <AuthNav />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
          {total} {total === 1 ? "property" : "properties"} match your requirements
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <p>Tap any property to open its full advert on the website shown on its card.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground/80 hover:border-primary hover:text-primary"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? "Checking property websites…" : `${all.length} listings · refresh`}
          </button>
        </div>



        <section aria-label="Property websites" className="mt-5 flex flex-wrap gap-3">
          {data.sources.map((source) => (
            <a key={source.name} href={source.url} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-border bg-card px-4 py-2 text-sm text-card-foreground">
              <span className="font-semibold">{source.name}</span>
              <span className="ml-2 text-muted-foreground">{source.count} listings{!source.available ? " · temporarily unavailable" : ""}</span>
            </a>
          ))}
          {[
            ["Kigali Property", "https://www.kigaliproperty.com/"],
            ["KigaliList", "https://kigalilist.com/"],
            ["Kigali Inspectify", "https://kigaliinspectify.com/"],
            ["Office Hub", "https://www.office-hub.com/rw"],
            ["Instant Offices", "https://www.instantoffices.com/de/rw/buro-mieten/kigali"],
            ["Booking.com", "https://www.booking.com/country/rw.en-gb.html"],
            ["Hotels.com", "https://uk.hotels.com/es/co10233147/hoteles-en-ruanda"],
            ["ZenHotels", "https://www.zenhotels.com/hotel/rwanda/"],
            ["Trip.com", "https://ca.trip.com/motels/country/rwanda.html"],
          ].map(([name, url]) => (
            <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-border bg-card px-4 py-2 text-sm text-card-foreground">
              <span className="font-semibold">{name}</span>
              <span className="ml-2 text-muted-foreground">visit website</span>
            </a>
          ))}
        </section>
        <div className="mt-6 flex flex-wrap gap-3 rounded-2xl border border-border bg-card p-4">
          <select
            className={selectClass}
            value={isLand ? "sale" : (search["deal"] ?? "")}
            onChange={(e) => update({ deal: e.target.value || undefined, min: undefined, max: undefined })}
          >
            {!isLand && <option value="">Rent & Buy</option>}
            {!isLand && <option value="rent">Rent</option>}
            <option value="sale">Buy</option>
          </select>

          <select
            className={selectClass}
            value={province ?? ""}
            onChange={(e) => update({ province: e.target.value || undefined, city: undefined })}
          >
            <option value="">Any province</option>
            {provinces.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            className={`${selectClass} capitalize`}
            value={search["type"] ?? ""}
            onChange={(e) => {
              const type = e.target.value || undefined;
              update(
                /land|plot/i.test(type ?? "")
                  ? { type, deal: "sale", beds: undefined, min: undefined, max: undefined }
                  : /^(apartment|house)$/i.test(type ?? "")
                    ? { type }
                    : { type, beds: undefined },
              );
            }}
          >
            <option value="">Any type</option>
            {propertyTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {hasBedrooms && (
          <select
            className={selectClass}
            value={search["beds"] ?? ""}
            onChange={(e) => update({ beds: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">Any bedrooms</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}+ beds
              </option>
            ))}
          </select>
          )}

          <select
            className={selectClass}
            value={budgetIndex >= 0 ? budgetIndex : 0}
            onChange={(e) => {
              const b = budgets[Number(e.target.value)];
              update({ min: b?.min, max: b?.max });
            }}
          >
            {budgets.map((b, i) => (
              <option key={b.label} value={i}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        {province && districts.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {province} districts
            </span>
            <button
              type="button"
              onClick={() => update({ city: undefined })}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                !search["city"]
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-foreground/80 hover:border-primary"
              }`}
            >
              All
            </button>
            {districts.map((d) => (
              <button
                key={d.city}
                type="button"
                onClick={() => update({ city: d.city })}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  search["city"] === d.city
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-foreground/80 hover:border-primary"
                }`}
              >
                {d.city} ({d.count})
              </button>
            ))}
          </div>
        )}

        {onRequest.length > 0 && (
          <a href="#price-on-request" className="mt-5 inline-block text-sm font-semibold text-primary">
            See {onRequest.length} with price on request ↓
          </a>
        )}

        {total === 0 ? (
          <div className="mt-16 text-center">
            <p className="text-lg font-semibold text-foreground">There is no match to your search</p>
            <p className="mt-2 text-sm text-muted-foreground">Try widening your budget, city or bedrooms.</p>
            <a
              href="https://www.houseinrwanda.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
            >
              Search on House in Rwanda
            </a>
          </div>
        ) : (
          <>
            {priced.length > 0 && (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {priced.map((l) => (
                  <ListingCard key={l.id} listing={l} />
                ))}
              </div>
            )}
            {onRequest.length > 0 && (
              <section id="price-on-request" className="mt-14 border-t border-border pt-8">
                <h2 className="font-display text-2xl font-bold text-foreground">Price on request ({onRequest.length})</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  These adverts show no price, so your budget filter does not apply to them. Ask the advertiser.
                </p>
                <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {onRequest.map((l) => (
                    <ListingCard key={l.id} listing={l} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      <footer className="bg-surface-light py-10 text-center text-sm text-surface-light-foreground/70">
        © 2026 Havenly Rwanda. Listings sourced from House in Rwanda, Ziinga, Home Rwanda, Terra, Nextline Homes, Quick Homes Rwanda, Kigali Rent and Plut Properties.
      </footer>

    </main>
  );
}
