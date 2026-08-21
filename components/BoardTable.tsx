"use client";

import { formatCents, formatRelative, displayTarget } from "@/lib/format";
import { trackOobEvent } from "@/lib/vemetric";
import { detectPlatform } from "@/lib/platform";
import type { Listing } from "@/lib/types";

function PlatformBadge({ emoji, name }: { emoji: string; name: string }) {
  return (
    <span
      title={name}
      aria-hidden="true"
      className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-surface border border-border text-[10px] leading-none"
    >
      {emoji}
    </span>
  );
}

function Favicon({ listing }: { listing: Listing }) {
  const name = displayTarget(listing.kind, listing.target);
  const platform = listing.kind === "url" ? detectPlatform(listing.target) : { name: "X", emoji: "✕" };

  if (listing.favicon_url) {
    return (
      <span className="relative shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={listing.favicon_url}
          alt=""
          width={36}
          height={36}
          className="w-9 h-9 rounded-lg border border-border object-cover bg-surface"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
        {platform && <PlatformBadge emoji={platform.emoji} name={platform.name} />}
      </span>
    );
  }
  return (
    <span
      title={platform?.name}
      className="relative shrink-0 w-9 h-9 rounded-lg bg-accent-tint text-accent-dark border border-border flex items-center justify-center text-base font-bold"
    >
      {platform ? platform.emoji : name.replace("@", "").charAt(0).toUpperCase()}
    </span>
  );
}

function RankMark({ rank }: { rank: number }) {
  if (rank <= 3) {
    return (
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white tnum">
        {rank}
      </span>
    );
  }
  return <span className="w-7 shrink-0 text-sm text-muted tnum">#{rank}</span>;
}

function rowStyle(rank: number): string {
  if (rank === 1) return "rounded-xl border-2 border-accent bg-accent-tint-strong px-2 -mx-2";
  if (rank <= 3) return "rounded-xl bg-accent-tint px-2 -mx-2";
  return "border-b border-border last:border-b-0";
}

export default function BoardTable({
  listings,
  rankOffset,
  onClaim,
}: {
  listings: Listing[];
  rankOffset: number;
  onClaim: (raw: string, amountDollars: number) => void;
}) {
  if (listings.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14 text-center text-muted">
        No bids yet. The first one takes #1 for $1, which is the cheapest #1 will ever be.
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="rounded-2xl bg-surface px-3 py-1 shadow-[0_12px_50px_rgba(40,38,36,0.08)] sm:px-5">
        {listings.map((listing, i) => {
          const rank = rankOffset + i + 1;
          const raw = listing.kind === "handle" ? `@${listing.target}` : listing.target;
          const bumpDollars = listing.amount_cents / 100 + 1;
          return (
            <div key={listing.id} className={`flex items-center gap-3 py-3 ${rowStyle(rank)}`}>
              <RankMark rank={rank} />
              <a
                href={`/go/${listing.id}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackOobEvent("listing_clicked", { listingId: listing.id, rank })}
                className="group flex min-w-0 flex-1 items-center gap-3"
              >
                <Favicon listing={listing} />
                <span className="min-w-0">
                  <span className="block font-semibold group-hover:text-accent transition-colors">
                    {displayTarget(listing.kind, listing.target)}
                  </span>
                  {listing.description && (
                    <span className="block text-muted text-xs mt-0.5 line-clamp-1 max-w-xs sm:max-w-sm">
                      {listing.description}
                    </span>
                  )}
                  <span className="block text-muted text-xs mt-0.5 tnum">
                    {formatRelative(listing.last_bid_at)} · {listing.clicks} clicks
                  </span>
                </span>
              </a>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className={`tnum font-bold ${rank === 1 ? "text-accent" : ""}`}>{formatCents(listing.amount_cents)}</span>
                <button
                  onClick={() => onClaim(raw, bumpDollars)}
                  className="rounded-full border border-border-strong bg-surface px-3 py-1 text-xs font-semibold whitespace-nowrap hover:bg-accent hover:border-accent hover:text-white transition-colors"
                >
                  take this spot — ${bumpDollars}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
