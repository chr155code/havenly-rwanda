import { Link } from "@tanstack/react-router";
import { Heart, LogIn } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

/** Session-aware header affordance: saved list when signed in, sign-in otherwise. */
export function AuthNav() {
  const { user, loading } = useAuth();

  if (loading) return <span className="h-9 w-24" aria-hidden />;

  if (user) {
    return (
      <Link
        to="/saved"
        className="flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
      >
        <Heart className="h-4 w-4" />
        Saved
      </Link>
    );
  }

  return (
    <Link
      to="/auth"
      className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
    >
      <LogIn className="h-4 w-4" />
      Sign in
    </Link>
  );
}
