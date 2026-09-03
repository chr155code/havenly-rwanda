import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Phone, Mail, User, Loader2 } from "lucide-react";
import { getOwnerContact } from "@/lib/contact.functions";

export function OwnerContact({ url }: { url: string }) {
  const [open, setOpen] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["owner-contact", url],
    queryFn: () => getOwnerContact({ data: { url } }),
    enabled: open,
    staleTime: 60 * 60 * 1000,
  });

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1 inline-flex items-center gap-2 rounded-xl border border-primary/40 px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        <Phone className="h-4 w-4" />
        Show owner contact
      </button>
    );
  }

  return (
    <div className="mt-1 rounded-xl border border-border bg-muted/40 p-3 text-sm">
      {isLoading ? (
        <span className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading contact…
        </span>
      ) : isError || !data ? (
        <span className="text-muted-foreground">Contact details unavailable right now.</span>
      ) : (
        <div className="space-y-1.5">
          {data.name && (
            <p className="font-semibold text-card-foreground">{data.name}</p>
          )}
          {data.phones.length === 0 && data.emails.length === 0 && (
            <p className="text-muted-foreground">No contact published for this advert.</p>
          )}
          {data.phones.map((p) => (
            <a key={p} href={`tel:${p}`} className="flex items-center gap-2 font-medium text-primary">
              <Phone className="h-4 w-4" />
              {p}
            </a>
          ))}
          {data.emails.map((e) => (
            <a key={e} href={`mailto:${e}`} className="flex items-center gap-2 text-muted-foreground break-all">
              <Mail className="h-4 w-4 shrink-0" />
              {e}
            </a>
          ))}
          {data.profileUrl && (
            <a
              href={data.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-muted-foreground underline-offset-2 hover:underline"
            >
              <User className="h-4 w-4" />
              {data.profileName ?? "View advertiser profile"}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
