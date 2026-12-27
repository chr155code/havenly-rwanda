import { BedDouble, Bath, MapPin, ArrowUpRight } from "lucide-react";
import { formatPrice, type Listing } from "@/lib/listings";
import { SaveButton } from "@/components/SaveButton";
import { OwnerContact } from "@/components/OwnerContact";
import { sourceOf } from "@/lib/listing-sources";

export function ListingCard({ listing }: { listing: Listing }) {
  const sourceName = sourceOf(listing.url)?.name ?? "Original website";
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition-all hover:-translate-y-1 hover:shadow-[var(--shadow-hover)]">
      <a href={listing.url} target="_blank" rel="noopener noreferrer" className="relative block aspect-[4/3] overflow-hidden bg-muted">
        {/* Shows through while a photo is missing or still loading */}
        <span className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          Photo not available yet
        </span>
        {listing.image && (
          <img
            src={listing.image}
            alt={listing.title}
            loading="lazy"
            className="relative h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary-foreground">
          For {listing.transaction.includes("rent") ? "rent" : "sale"}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-card/90 px-3 py-1 text-xs font-medium capitalize text-card-foreground">
          {listing.type}
        </span>
        <SaveButton listing={listing} />
      </a>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="text-xs font-semibold text-muted-foreground">Listed on {sourceName}</p>
        <a href={listing.url} target="_blank" rel="noopener noreferrer">
          <h3 className="line-clamp-2 text-base font-semibold text-card-foreground">{listing.title}</h3>
        </a>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" />
          <span className="line-clamp-1">{listing.location}</span>
        </p>
        <p className="text-lg font-bold text-primary">{formatPrice(listing)}</p>

        {sourceName === "House in Rwanda" ? <OwnerContact url={listing.url} /> : (
          <a href={listing.url} target="_blank" rel="noopener noreferrer" className="mt-1 text-sm font-semibold text-primary">
            Contact advertiser on {sourceName}
          </a>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-sm text-muted-foreground">
          <div className="flex gap-4">
            {listing.bedrooms ? (
              <span className="flex items-center gap-1.5">
                <BedDouble className="h-4 w-4" />
                {listing.bedrooms}
              </span>
            ) : null}
            {listing.bathrooms ? (
              <span className="flex items-center gap-1.5">
                <Bath className="h-4 w-4" />
                {listing.bathrooms}
              </span>
            ) : null}
          </div>
          <a
            href={listing.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 font-medium text-primary"
          >
            {sourceName}
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}
