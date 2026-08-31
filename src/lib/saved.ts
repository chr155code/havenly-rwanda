import { supabase } from "@/integrations/supabase/client";
import type { Listing } from "./listings";

export type SavedProperty = {
  id: string;
  listing_id: string;
  title: string;
  url: string;
  image: string | null;
  transaction: string | null;
  type: string | null;
  city: string | null;
  location: string | null;
  bedrooms: number | null;
  currency: string | null;
  saved_price: number | null;
  last_price: number | null;
  status: string;
  last_checked_at: string | null;
  created_at: string;
};

export async function fetchSaved(): Promise<SavedProperty[]> {
  const { data, error } = await supabase
    .from("saved_properties")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as SavedProperty[];
}

export async function saveListing(userId: string, l: Listing) {
  const { error } = await supabase.from("saved_properties").upsert(
    {
      user_id: userId,
      listing_id: l.id,
      title: l.title,
      url: l.url,
      image: l.image,
      transaction: l.transaction,
      type: l.type,
      city: l.city,
      location: l.location,
      bedrooms: l.bedrooms,
      currency: l.currency,
      saved_price: l.priceValue,
      last_price: l.priceValue,
      status: "available",
    },
    { onConflict: "user_id,listing_id" },
  );
  if (error) throw error;
}

export async function unsaveListing(listingId: string) {
  const { error } = await supabase.from("saved_properties").delete().eq("listing_id", listingId);
  if (error) throw error;
}

export type AlertPrefs = {
  email: string | null;
  phone: string | null;
  notify_email: boolean;
  notify_sms: boolean;
};

export async function fetchPrefs(userId: string): Promise<AlertPrefs | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("email, phone, notify_email, notify_sms")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data as AlertPrefs | null) ?? null;
}

export async function savePrefs(userId: string, prefs: Partial<AlertPrefs>) {
  const { error } = await supabase
    .from("profiles")
    .upsert({ id: userId, ...prefs }, { onConflict: "id" });
  if (error) throw error;
}
