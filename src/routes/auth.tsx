import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/hooks/useAuth";
import logoImg from "@/assets/havenly-logo.png.asset.json";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in to Havenly Rwanda — Save Properties" },
      {
        name: "description",
        content:
          "Create a free Havenly Rwanda account to save houses, apartments and land, and get alerted when a price changes or a property is taken.",
      },
      { property: "og:title", content: "Sign in to Havenly Rwanda" },
      {
        property: "og:description",
        content: "Save properties you like and get notified about price changes or when they are taken.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const inputClass =
  "w-full rounded-xl border border-border bg-card px-3 py-3 text-sm text-card-foreground outline-none focus:border-primary";

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentConfirmation, setSentConfirmation] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/saved", replace: true });
  }, [loading, user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      toast.error("Enter your email and a password of at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          setSentConfirmation(true);
          toast.success("Check your email to confirm your account.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Google sign-in failed. Please try again.");
      return;
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="bg-header">
        <div className="mx-auto flex max-w-6xl items-center px-5 py-4">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
            <img src={logoImg.url} alt="Havenly Rwanda logo" width={36} height={36} className="h-9 w-9" />
            Havenly <span className="text-primary">Rwanda</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-md flex-1 px-5 py-14">
        <div className="rounded-3xl border border-border bg-card p-7">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15">
            <Heart className="h-5 w-5 text-primary" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-bold text-card-foreground">
            {mode === "signin" ? "Welcome back" : "Create your free account"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Save properties you can't afford right now and we'll alert you if the price changes or the
            property gets taken.
          </p>

          {sentConfirmation ? (
            <p className="mt-6 rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm text-foreground">
              We sent a confirmation link to {email}. Click it to activate your account, then sign in.
            </p>
          ) : null}

          <form onSubmit={submit} className="mt-6 space-y-3">
            <input
              className={inputClass}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              maxLength={255}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className={inputClass}
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder="Password"
              value={password}
              maxLength={100}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>

          <button
            type="button"
            onClick={() => void google()}
            className="w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold text-foreground hover:border-primary"
          >
            Continue with Google
          </button>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signin" ? "New to Havenly?" : "Already have an account?"}{" "}
            <button
              type="button"
              className="font-semibold text-primary"
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
