import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import heroImg from "@/assets/hero-rwanda.jpg";
import logoImg from "@/assets/havenly_logo.png";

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
  const [showPassword, setShowPassword] = useState(false);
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

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="bg-header">
        <div className="mx-auto flex max-w-6xl items-center px-5 py-4">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
            <img src={logoImg} alt="Havenly Rwanda logo" width={48} height={48} className="h-12 w-12" />
            Havenly <span className="text-primary">Rwanda</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-10">
        <div className="grid w-full overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-hover)] md:grid-cols-2">
          <div className="relative min-h-44">
            <img src={heroImg} alt="Green hills of Rwanda" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-header via-header/40 to-transparent" />
            <p className="absolute bottom-6 left-6 right-6 font-display text-3xl font-bold leading-tight text-foreground md:bottom-10 md:left-10 md:text-4xl">
              Your next home in Rwanda starts here.
            </p>
          </div>

          <div className="p-7 md:p-10">
            <h1 className="font-display text-3xl font-bold text-card-foreground">
              {mode === "signin" ? "Welcome back" : "Create your free account"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Save the homes you like and come back to them any time.
            </p>

          {sentConfirmation ? (
            <p className="mt-6 rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm text-foreground">
              We sent a confirmation link to {email}. Click it to activate your account, then sign in.
            </p>
          ) : null}

          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="relative block">
              <span className="sr-only">Email</span>
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className={`${inputClass} !pl-11`}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              maxLength={255}
              onChange={(e) => setEmail(e.target.value)}
            />
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className={`${inputClass} !px-11`}
              aria-label="Password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder="Password"
              value={password}
              maxLength={100}
              onChange={(e) => setPassword(e.target.value)}
            />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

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
      </div>
    </main>
  );
}
