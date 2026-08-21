import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, ShieldCheck, Wallet, SlidersHorizontal } from "lucide-react";
import { cities, propertyTypes, rentBudgets, saleBudgets, listings } from "@/lib/listings";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Havenly — Find Houses to Rent or Buy in Rwanda" },
      {
        name: "description",
        content:
          "Tell us your requirements and instantly see matching houses, apartments and land in Rwanda, linked straight to House in Rwanda.",
      },
      { property: "og:title", content: "Havenly — Find Houses to Rent or Buy in Rwanda" },
      {
        property: "og:description",
        content: "Set your budget, city and bedrooms and get matching Rwandan properties instantly.",
      },
    ],
  }),
  component: Index,
});

const selectClass =
  "w-full rounded-xl border border-border bg-card px-3 py-3 text-sm text-card-foreground outline-none focus:border-primary";

function Index() {
  const navigate = useNavigate();
  const [deal, setDeal] = useState<"rent" | "sale">("rent");
  const [city, setCity] = useState("");
  const [type, setType] = useState("");
  const [beds, setBeds] = useState("");
  const [budget, setBudget] = useState("0");

  const budgets = deal === "rent" ? rentBudgets : saleBudgets;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const b = budgets[Number(budget)] ?? budgets[0]!;
    navigate({
      to: "/listings",
      search: {
        deal,
        city: city || undefined,
        type: type || undefined,
        beds: beds ? Number(beds) : undefined,
        min: b.min,
        max: b.max,
      },
    });
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <span className="text-xl font-bold tracking-tight text-foreground">Havenly</span>
        <Link to="/listings" search={{}} className="text-sm font-medium text-primary hover:underline">
          Browse all properties
        </Link>
      </header>

      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 text-center">
          <span className="inline-block rounded-full bg-secondary px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-secondary-foreground">
            Rwanda's property finder
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-6xl">
            Tell us what you need. <span className="text-primary">We'll match the house.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
            Fill in your requirements and see live listings from House in Rwanda — one click takes you to
            the original advert.
          </p>

          <form
            onSubmit={submit}
            className="mx-auto mt-10 rounded-3xl border border-border bg-card p-5 text-left shadow-[var(--shadow-card)] sm:p-7"
          >
            <div className="mb-5 inline-flex rounded-full bg-muted p-1">
              {(["rent", "sale"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDeal(d);
                    setBudget("0");
                  }}
                  className={`rounded-full px-6 py-2 text-sm font-semibold capitalize transition-colors ${
                    deal === d ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  {d === "rent" ? "Rent" : "Buy"}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  City
                </span>
                <select className={selectClass} value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="">Any city</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Property type
                </span>
                <select className={selectClass} value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">Any type</option>
                  {propertyTypes.map((t) => (
                    <option key={t} value={t} className="capitalize">
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Bedrooms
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

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Budget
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
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Search className="h-5 w-5" />
              Show matching properties
            </button>
          </form>

          <div className="mt-14 grid gap-8 sm:grid-cols-3">
            {[
              { icon: SlidersHorizontal, title: "Requirement-based", text: "Filters that match how you actually search." },
              { icon: ShieldCheck, title: "Real adverts", text: `${listings.length} live properties from House in Rwanda.` },
              { icon: Wallet, title: "Direct contact", text: "Every card links to the original listing page." },
            ].map((f) => (
              <div key={f.title} className="text-center">
                <f.icon className="mx-auto h-6 w-6 text-primary" />
                <h3 className="mt-3 font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        Listings sourced from houseinrwanda.com
      </footer>
    </main>
  );
}
