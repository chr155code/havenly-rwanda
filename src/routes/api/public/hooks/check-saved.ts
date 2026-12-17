import { createFileRoute } from "@tanstack/react-router";
import { coveredBySavedChecker } from "@/lib/listing-sources";

/**
 * Re-checks every saved property against the newest House in Rwanda adverts and
 * records price changes / disappearance so users see alerts on their saved page.
 * Called on a schedule; protected by the project cron secret.
 */
export const Route = createFileRoute("/api/public/hooks/check-saved")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const provided =
          request.headers.get("x-cron-secret") ??
          request.headers.get("authorization")?.replace("Bearer ", "");

        const { fetchLiveListings } = await import("@/lib/hir.server");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: tokenRow } = await supabaseAdmin
          .from("app_secrets")
          .select("value")
          .eq("key", "cron_token")
          .maybeSingle();
        if (!provided || !tokenRow?.value || provided !== tokenRow.value) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }

        const live = await fetchLiveListings();
        if (live.length === 0) {
          return new Response(JSON.stringify({ checked: 0, reason: "no live data" }), {
            headers: { "Content-Type": "application/json" },
          });
        }
        const byId = new Map(live.map((l) => [l.id, l]));

        const { data: rows, error } = await supabaseAdmin
          .from("saved_properties")
          .select("id, listing_id, last_price, status, url");
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const now = new Date().toISOString();
        let changed = 0;

        for (const row of rows ?? []) {
          // Partner adverts are not covered by this House in Rwanda checker.
          // Never mark them as taken just because they are absent from that feed.
          if (!coveredBySavedChecker(row.url)) continue;
          const match = byId.get(row.listing_id);
          const nextStatus = match ? "available" : "taken";
          const nextPrice = match?.priceValue ?? row.last_price;
          const priceMoved = match && nextPrice !== null && Number(row.last_price) !== Number(nextPrice);
          const statusMoved = row.status !== nextStatus;

          const notify = Boolean(priceMoved || statusMoved);
          if (notify) changed += 1;
          const patch = {
            last_checked_at: now,
            ...(priceMoved ? { last_price: Number(nextPrice) } : {}),
            ...(statusMoved ? { status: nextStatus } : {}),
            ...(notify ? { last_notified_at: now } : {}),
          };

          await supabaseAdmin.from("saved_properties").update(patch).eq("id", row.id);
        }

        return new Response(JSON.stringify({ checked: rows?.length ?? 0, changed }), {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
