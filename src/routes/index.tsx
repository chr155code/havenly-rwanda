import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  AlertCircle,
  Search,
  ShieldCheck,
  TrendingUp,
  MapPin,
  Home as HomeIcon,
  BedDouble,
  DollarSign,
  Building2,
} from "lucide-react";
import { propertyTypes, rentBudgets, saleBudgets, listings } from "@/lib/listings";
import heroImg from "@/assets/hero-rwanda.jpg";
import easternImg from "@/assets/city-eastern.jpg";
import kigaliImg from "@/assets/city-kigali.jpg";
import musanzeImg from "@/assets/city-musanze.jpg";
import huyeImg from "@/assets/city-huye.jpg";
import rubavuImg from "@/assets/city-rubavu.jpg";
import { provinces } from "@/lib/provinces";
import logoImg from "@/assets/havenly_logo.png";
import { AuthNav } from "@/components/AuthNav";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Havenly Rwanda — Find Houses to Rent or Buy" },
      {
        name: "description",
        content:
          "Find matching houses, apartments and land in Rwanda from House in Rwanda, Ziinga, Home Rwanda, Terra, Nextline Homes and Quick Homes Rwanda, linked to their original adverts.",
      },
      { property: "og:title", content: "Havenly Rwanda — Find Houses to Rent or Buy" },
      {
        property: "og:description",
        content: "Set your budget, city and bedrooms and get matching Rwandan properties instantly.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const selectClass =
  "w-full appearance-none rounded-xl border border-border/70 bg-card/60 px-3 py-3 text-sm text-foreground outline-none backdrop-blur focus:border-primary";

const labelClass =
  "mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground";

const provinceCards = [
  { name: "Kigali City", img: kigaliImg, blurb: "Gasabo · Kicukiro · Nyarugenge" },
  { name: "Northern", img: musanzeImg, blurb: "Musanze · Burera · Gicumbi" },
  { name: "Southern", img: huyeImg, blurb: "Huye · Muhanga · Nyanza" },
  { name: "Eastern", img: easternImg, blurb: "Bugesera · Rwamagana · Kayonza" },
  { name: "Western", img: rubavuImg, blurb: "Rubavu · Karongi · Rusizi" },
];

function Index() {
  const navigate = useNavigate();
  const [deal, setDeal] = useState<"rent" | "sale">("rent");
  const [province, setProvince] = useState("");
  const [type, setType] = useState("");
  const [beds, setBeds] = useState("");
  const [budget, setBudget] = useState("0");
  const [error, setError] = useState("");

  const isLand = /land|plot/i.test(type);
  const hasBedrooms = /^(apartment|house)$/i.test(type);
  const budgets = deal === "rent" ? rentBudgets : saleBudgets;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!type && budget === "0") {
      setError("Please choose a property type or a budget first — tell us what you really want.");
      return;
    }
    setError("");
    const b = budgets[Number(budget)] ?? budgets[0]!;
    navigate({
      to: "/listings",
      search: {
        deal,
        province: province || undefined,
        type: type || undefined,
        beds: hasBedrooms && beds ? Number(beds) : undefined,
        min: b.min,
        max: b.max,
      },
    });
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="bg-header">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <span className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
            <img src={logoImg} alt="Havenly Rwanda logo" width={48} height={48} className="h-12 w-12" />
            Havenly <span className="text-primary">Rwanda</span>
          </span>
          <div className="flex items-center gap-5">
            <nav className="hidden items-center gap-7 text-sm font-medium text-foreground/85 md:flex">
              <Link to="/listings" search={{}} className="hover:text-primary">
                Browse Properties
              </Link>
              <Link to="/listings" search={{ deal: "rent" }} className="hover:text-primary">
                Rent
              </Link>
              <Link to="/listings" search={{ deal: "sale" }} className="hover:text-primary">
                Buy
              </Link>
            </nav>
            <AuthNav />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImg}
          alt="Green rolling hills of Rwanda at sunrise"
          width={1920}
          height={1080}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-[image:var(--gradient-hero)]" />

        <div className="mx-auto max-w-5xl px-5 pb-14 pt-12 text-center sm:pt-16">
          <span className="inline-block rounded-full border border-primary/40 bg-primary/15 px-4 py-1.5 text-xs font-semibold text-foreground backdrop-blur">
            🇷🇼 Rwanda's #1 Property Platform
          </span>
          <h1 className="mt-7 font-display text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-6xl">
            Find Your Dream Home
            <br />
            <span className="text-primary">in Rwanda</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-foreground/85">
            Fill in your requirements below and we'll show you matching properties instantly.
          </p>
          <p className="mt-3 text-sm text-foreground/75">House in Rwanda · Ziinga · Home Rwanda · Terra · Nextline Homes · Quick Homes Rwanda · Kigali Rent · Plut Properties</p>
          <p className="mt-1 text-sm text-foreground/75">
            {[
              ["Kigali Property", "https://www.kigaliproperty.com/"],
              ["KigaliList", "https://kigalilist.com/"],
              ["Kigali Inspectify", "https://kigaliinspectify.com/"],
              ["Office Hub", "https://www.office-hub.com/rw"],
              ["Instant Offices", "https://www.instantoffices.com/de/rw/buro-mieten/kigali"],
            ].map(([name, url], i) => (
              <span key={name}>
                {i > 0 && " · "}
                <a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                  {name}
                </a>
              </span>
            ))}
            {" · "}
            <Link to="/listings" search={{ type: "office" }} className="hover:text-primary">
              Offices for business
            </Link>
          </p>
          <p className="mt-1 text-sm text-foreground/75">
            Hotels & motels:{" "}
            {[
              ["Booking.com", "https://www.booking.com/country/rw.en-gb.html"],
              ["Hotels.com", "https://uk.hotels.com/es/co10233147/hoteles-en-ruanda"],
              ["ZenHotels", "https://www.zenhotels.com/hotel/rwanda/"],
              ["Trip.com", "https://ca.trip.com/motels/country/rwanda.html"],
            ].map(([name, url], i) => (
              <span key={name}>
                {i > 0 && " · "}
                <a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                  {name}
                </a>
              </span>
            ))}
          </p>

          <form onSubmit={submit} className="mt-9">
            <div className="mx-auto mb-6 inline-flex rounded-full border border-border/60 bg-card/50 p-1 backdrop-blur">
              {(isLand ? (["sale"] as const) : (["rent", "sale"] as const)).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDeal(d);
                    setBudget("0");
                  }}
                  className={`rounded-full px-8 py-2 text-sm font-semibold transition-colors ${
                    deal === d ? "bg-primary text-primary-foreground" : "text-foreground/80"
                  }`}
                >
                  {d === "rent" ? "Rent" : "Buy"}
                </button>
              ))}
            </div>

            <div className="rounded-3xl border border-border/60 bg-card/35 p-5 text-left shadow-[var(--shadow-card)] backdrop-blur-md sm:p-6">
              <div className={`grid gap-4 sm:grid-cols-2 ${hasBedrooms ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
                <label className="block">
                  <span className={labelClass}>
                    <MapPin className="h-3.5 w-3.5" /> Province
                  </span>
                  <select className={selectClass} value={province} onChange={(e) => setProvince(e.target.value)}>
                    <option value="">Any province</option>
                    {provinces.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={labelClass}>
                    <HomeIcon className="h-3.5 w-3.5" /> Type
                  </span>
                  <select className={`${selectClass} capitalize`} value={type} onChange={(e) => {
                    setType(e.target.value);
                    setBeds("");
                    // Land is only offered for sale
                    if (/land|plot/i.test(e.target.value) && deal === "rent") {
                      setDeal("sale");
                      setBudget("0");
                    }
                  }}>
                    <option value="">Any type</option>
                    {propertyTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                {hasBedrooms && (
                <label className="block">
                  <span className={labelClass}>
                    <BedDouble className="h-3.5 w-3.5" /> Bedrooms
                  </span>
                  <select className={selectClass} value={beds} onChange={(e) => setBeds(e.target.value)}>
                    <option value="">Any</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}+ beds
                      </option>
                    ))}
                  </select>
                </label>
                )}

                <label className="block">
                  <span className={labelClass}>
                    <DollarSign className="h-3.5 w-3.5" /> Budget
                  </span>
                  <select className={selectClass} value={budget} onChange={(e) => setBudget(e.target.value)}>
                    {budgets.map((b, i) => (
                      <option key={b.label} value={i}>
                        {b.label}
                      </option>
                    ))}
                  </select>
</label>
              </div>

              <button
                type="submit"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-surface-light px-6 py-4 text-base font-semibold text-primary transition-transform hover:-translate-y-0.5"
              >
                <Search className="h-5 w-5" />
                Search {deal === "rent" ? "Rentals" : "Properties for Sale"}
              </button>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-left text-sm font-medium text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}
            </div>
          </form>

          <div className="mt-10 flex flex-wrap items-start justify-center gap-10">
            {[
              { value: `${listings.length}+`, label: "Properties Listed" },
              { value: "5", label: "Provinces Covered" },
              { value: "4,500+", label: "Happy Renters & Buyers" },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-2xl font-bold text-foreground">{s.value}</p>
                <p className="text-xs text-foreground/75">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular cities */}
      <section className="bg-background py-16">
        <div className="mx-auto max-w-6xl px-5">
          <p className="text-center text-sm font-semibold text-primary">Across Rwanda</p>
          <h2 className="mt-2 text-center font-display text-3xl font-bold text-foreground sm:text-4xl">
            Browse by Province
          </h2>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {provinceCards.map((c) => (
              <Link
                key={c.name}
                to="/listings"
                search={{ province: c.name }}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl sm:aspect-[3/2] lg:aspect-[4/5]"
              >
                <img
                  src={c.img}
                  alt={`${c.name} Province, Rwanda`}
                  loading="lazy"
                  width={800}
                  height={1000}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
                <div className="absolute bottom-4 left-4">
                  <p className="flex items-center gap-1.5 font-semibold text-foreground">
                    <MapPin className="h-4 w-4" />
                    {c.name}
                  </p>
                  <p className="text-xs text-foreground/80">{c.blurb}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="border-t border-border bg-header py-16">
        <div className="mx-auto max-w-6xl px-5">
          <p className="text-center text-sm font-semibold text-primary">Why Havenly?</p>
          <h2 className="mt-2 text-center font-display text-3xl font-bold text-foreground sm:text-4xl">
            Rwanda's Most Trusted Platform
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: Search, title: "Easy to Search", text: "Powerful filters to find your perfect home fast." },
              { icon: ShieldCheck, title: "Real Listings", text: "Compare House in Rwanda, Ziinga, Home Rwanda, Terra, Nextline Homes and Quick Homes Rwanda. Each card names its source and links to the original advert." },
              { icon: TrendingUp, title: "Best Prices", text: "Direct from owners and agents, no hidden fees." },
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border border-border bg-card/60 p-8 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15">
                  <f.icon className="h-5 w-5 text-primary" />
                </span>
                <h3 className="mt-5 font-semibold text-foreground">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="more-sites-title" className="mx-auto max-w-6xl px-5 pt-12">
        <h2 id="more-sites-title" className="font-display text-3xl font-bold text-foreground">More places to search</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          These open other websites. Their adverts are not included in our search results.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Kigali Property", "Houses, apartments and land", "https://www.kigaliproperty.com/"],
            ["KigaliList", "Homes, plots and commercial property", "https://kigalilist.com/"],
            ["Kigali Inspectify", "Homes, offices and warehouses", "https://kigaliinspectify.com/"],
            ["Office Hub", "Coworking and serviced offices", "https://www.office-hub.com/rw"],
            ["Instant Offices", "Flexible offices in Kigali", "https://www.instantoffices.com/de/rw/buro-mieten/kigali"],
            ["Booking.com", "Hotels and guesthouses", "https://www.booking.com/country/rw.en-gb.html"],
            ["Hotels.com", "Hotels across Rwanda", "https://uk.hotels.com/es/co10233147/hoteles-en-ruanda"],
            ["ZenHotels", "Hotels and motels", "https://www.zenhotels.com/hotel/rwanda/"],
            ["Trip.com", "Motels", "https://ca.trip.com/motels/country/rwanda.html"],
          ].map(([name, offers, url]) => (
            <article key={name} className="rounded-2xl border border-border bg-card p-5">
              <h3 className="text-lg font-bold text-card-foreground">{name}</h3>
              <p className="text-sm text-muted-foreground">{offers}</p>
              <a href={url} target="_blank" rel="noopener noreferrer" className="mt-4 block text-sm font-semibold text-primary">
                Visit website
              </a>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="hotels-title" className="mx-auto max-w-6xl px-5 py-12">
        <h2 id="hotels-title" className="font-display text-3xl font-bold text-foreground">Hotels & motels</h2>
        <p className="mt-2 text-sm text-muted-foreground">Contact each place directly to check prices and free rooms.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: "Migano Hotel", town: "Musanze", phone: "+250783971050", url: "https://www.miganohotels.com/" },
            { name: "Migano Rubavu", town: "Rubavu", phone: "+250782110344", url: "https://www.miganohotels.com/migano-rubavu/" },
            { name: "La Palme Hotel", town: "Musanze", phone: "+250787495453", url: "https://lapalmehotel.net/" },
            { name: "M Hotel", town: "Kigali", phone: "+250790907777", url: "https://mhotelkigali.com/" },
          ].map((h) => (
            <article key={h.name} className="rounded-2xl border border-border bg-card p-5">
              <h3 className="text-lg font-bold text-card-foreground">{h.name}</h3>
              <p className="text-sm text-muted-foreground">{h.town}</p>
              <a href={`tel:${h.phone}`} className="mt-4 block text-sm text-card-foreground hover:text-primary">{h.phone}</a>
              <a href={h.url} target="_blank" rel="noopener noreferrer" className="mt-1 block text-sm font-semibold text-primary">
                Visit website
              </a>
            </article>
          ))}
        </div>
      </section>

      <footer className="bg-surface-light py-10 text-surface-light-foreground">
        <div className="mx-auto max-w-6xl px-5">
          <p className="flex items-center gap-2 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Building2 className="h-4 w-4 text-primary-foreground" />
            </span>
            Havenly Rwanda
          </p>
          <p className="mt-6 text-sm opacity-70">
            © 2026 Havenly Rwanda. Listings sourced from House in Rwanda, Ziinga, Home Rwanda, Terra, Nextline Homes and Quick Homes Rwanda.
          </p>
        </div>
      </footer>
    </main>
  );
}
