import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { fetchSaved, saveListing, unsaveListing } from "@/lib/saved";
import type { Listing } from "@/lib/listings";

/** Heart toggle that stores a property in the signed-in user's watchlist. */
export function SaveButton({ listing }: { listing: Listing }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: saved } = useQuery({
    queryKey: ["saved"],
    queryFn: fetchSaved,
    enabled: !!user,
    staleTime: 60_000,
  });

  const isSaved = !!saved?.some((s) => s.listing_id === listing.id);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) return;
      if (isSaved) await unsaveListing(listing.id);
      else await saveListing(user.id, listing);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved"] });
      toast.success(isSaved ? "Removed from your saved properties" : "Saved — we'll alert you if it changes");
    },
    onError: () => toast.error("Could not update your saved properties."),
  });

  return (
    <button
      type="button"
      aria-label={isSaved ? "Remove from saved properties" : "Save this property"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
          toast("Sign in to save properties and get alerts");
          navigate({ to: "/auth" });
          return;
        }
        mutation.mutate();
      }}
      className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-card/90 text-foreground shadow transition-colors hover:text-primary"
    >
      <Heart className={`h-4.5 w-4.5 ${isSaved ? "fill-primary text-primary" : ""}`} />
    </button>
  );
}
