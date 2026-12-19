import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, BellRing, Heart, LogOut, MapPin, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { fetchSaved, unsaveListing, fetchPrefs, savePrefs, type SavedProperty } from "@/lib/saved";
import logoImg from "@/assets/havenly-logo.png.asset.json";
import { sourceOf } from "@/lib/listing-sources";

export const Route = createFileRoute("/_authenticated/saved")({
  head: () => ({
    meta: [
      { title: "My Saved Properties — Havenly Rwanda" },
      {
        name: "description",
        content:
          "Your saved Rwandan houses, apartments and land, with alerts when a price changes or a property is taken.",
      },
      { property: "og:title", content: "My Saved Properties — Havenly Rwanda" },
      { property: "og:description", content: "Track saved properties and price alerts on Havenly Rwanda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SavedPage,
});

const money = (v: number | null, currency: string | null) =>
  v ? `${new Intl.NumberFormat("en-US").format(v)} ${currency === "USD" ? "USD" : "RWF"}` : "Price on request";

function priceNote(s: SavedProperty) {
  if (s.status === "taken") return { text: "No longer listed — it looks taken", tone: "warn" as const, icon: BellRing };
  if (s.saved_price && s.last_price && s.last_price > s.saved_price)
    return { text: `Price went up to ${money(s.last_price, s.currency)}`, tone: "warn" as const, icon: TrendingUp };
  if (s.saved_price && s.last_price && s.last_price < s.saved_price)
    return { text: `Price dropped to ${money(s.last_price, s.currency)}`, tone: "good" as const, icon: TrendingDown };
  return null;
}

function SavedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: saved = [], isLoading } = useQuery({ queryKey: ["saved"], queryFn: fetchSaved });

  const [phone, setPhone] = useState("");
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifySms, setNotifySms] = useState(false);

  const { data: prefs } = useQuery({
    queryKey: ["prefs", user?.id],
    queryFn: () => fetchPrefs(user!.id),
    enabled: !!user,
  });

  useEffect(() => {
    if (!prefs) return;
    setPhone(prefs.phone ?? "");
    setNotifyEmail(prefs.notify_email);
    setNotifySms(prefs.notify_sms);
  }, [prefs]);

  const remove = useMutation({
    mutationFn: (listingId: string) => unsaveListing(listingId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["saved"] }),
  });

  const updatePrefs = useMutation({
    mutationFn: () =>
      savePrefs(user!.id, {
        email: user!.email ?? null,
        phone: phone.trim().slice(0, 20) || null,
        notify_email: notifyEmail,
        notify_sms: notifySms,
      }),
    onSuccess: () => toast.success("Alert settings saved"),
    onError: () => toast.error("Could not save your alert settings."),
  });

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="bg-header">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-4">
          <Link to="/" className="flex items-center gap-2 text-sm font-medium text-foreground/80 hover:text-primary">
            <ArrowLeft className="h-4 w-4" />
            Search
          </Link>
          <span className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground">
            <img src={logoImg.url} alt="Havenly Rwanda logo" width={32} height={32} className="h-8 w-8" />
            Havenly <span className="text-primary">Rwanda</span>
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex items-center gap-1.5 text-sm text-foreground/80 hover:text-primary"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10">
        <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">My saved properties</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We keep checking House in Rwanda for you. If the price of a saved house, apartment or plot of land
          changes — or the advert disappears because it was taken — you get an alert.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Ziinga, Home Rwanda, Terra, Nextline Homes and Quick Homes Rwanda properties can also be saved. Check their original adverts for price and availability; automatic tracking currently covers House in Rwanda only.</p>

        <section className="mt-6 rounded-2xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
            <BellRing className="h-4 w-4 text-primary" /> Alert settings
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Email
              </span>
              <input
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground"
                value={user?.email ?? ""}
                readOnly
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Phone (for SMS later)
              </span>
              <input
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground"
                placeholder="+250 7.. .. .. .."
                value={phone}
                maxLength={20}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-5 text-sm text-foreground/85">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} />
              Email me
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifySms} onChange={(e) => setNotifySms(e.target.checked)} />
              SMS me (coming soon)
            </label>
          </div>
          <button
            type="button"
            onClick={() => updatePrefs.mutate()}
            className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Save alert settings
          </button>
        </section>

        {isLoading ? (
          <p className="mt-10 text-sm text-muted-foreground">Loading your saved properties…</p>
        ) : saved.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-border bg-card p-10 text-center">
            <Heart className="mx-auto h-6 w-6 text-primary" />
            <p className="mt-4 font-semibold text-card-foreground">You haven't saved any property yet</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Tap the heart on any property to keep an eye on it.
            </p>
            <Link
              to="/listings"
              search={{}}
              className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
            >
              Browse properties
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {saved.map((s) => {
              const note = priceNote(s);
              return (
                <article key={s.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                  {s.image ? (
                    <img src={s.image} alt={s.title} loading="lazy" className="h-40 w-full object-cover" />
                  ) : null}
                  <div className="space-y-2 p-5">
                    <p className="text-xs font-semibold text-muted-foreground">Listed on {sourceOf(s.url)?.name ?? "Original website"}</p>
                    <h3 className="line-clamp-2 text-base font-semibold text-card-foreground">{s.title}</h3>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span className="line-clamp-1">{s.location}</span>
                    </p>
                    <p className="text-lg font-bold text-primary">{money(s.last_price ?? s.saved_price, s.currency)}</p>
                    {note ? (
                      <p
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${
                          note.tone === "good" ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"
                        }`}
                      >
                        <note.icon className="h-3.5 w-3.5" />
                        {note.text}
                      </p>
                    ) : null}
                    <div className="flex items-center justify-between pt-2">
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-primary"
                      >
                        View advert
                      </a>
                      <button
                        type="button"
                        onClick={() => remove.mutate(s.listing_id)}
                        aria-label="Remove saved property"
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
