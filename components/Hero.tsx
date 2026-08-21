"use client";

import Link from "next/link";
import { formatCents, formatDuration, displayTarget, resolveTargetUrl } from "@/lib/format";
import type { HeroState } from "@/lib/types";
import type { VisitorCounts } from "@/lib/vemetric-api";

function OnlineBadge({ counts }: { counts: VisitorCounts }) {
  const dashboardUrl = process.env.NEXT_PUBLIC_VEMETRIC_PUBLIC_URL;
  const inner = (
    <>
      <span className="relative flex h-2 w-2">
        <span className="pulse-dot absolute inline-flex h-full w-full rounded-full bg-live" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-live" />
      </span>
      <span className="tnum">
        {counts.online != null ? `${counts.online} online` : "live"}
        {counts.today != null ? ` · ${counts.today} today` : ""}
      </span>
      <span className="text-accent">see stats →</span>
    </>
  );
  const className =
    "inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm text-muted hover:border-accent hover:text-foreground transition-colors";
  return dashboardUrl ? (
    <a href={dashboardUrl} target="_blank" rel="noopener noreferrer" className={className}>
      {inner}
    </a>
  ) : (
    <Link href="/stats" className={className}>
      {inner}
    </Link>
  );
}

export default function Hero({
  hero,
  staleNotice,
  onOutbid,
  counts,
}: {
  hero: HeroState;
  staleNotice: string | null;
  onOutbid: (amountCents: number) => void;
  counts: VisitorCounts;
}) {
  return (
    <section className="relative overflow-hidden bg-background">
      <div className="relative max-w-2xl mx-auto px-4 pt-8 pb-10 sm:pt-10 sm:pb-12 text-center">
        <div className="flex justify-center">
          <OnlineBadge counts={counts} />
        </div>

        {staleNotice && <p className="mt-3 text-xs text-muted">{staleNotice}</p>}

        {hero.kind === "empty" && <EmptyHero hero={hero} onOutbid={onOutbid} />}
        {hero.kind === "held" && <HeldHero hero={hero} onOutbid={onOutbid} />}
        {hero.kind === "reclaimed" && <ReclaimedHero hero={hero} onOutbid={onOutbid} />}
        {hero.kind === "absurd" && <AbsurdHero hero={hero} onOutbid={onOutbid} />}
      </div>
    </section>
  );
}

function BidButton({ amountCents, onOutbid, children }: { amountCents: number; onOutbid: (c: number) => void; children: React.ReactNode }) {
  return (
    <button
      onClick={() => onOutbid(amountCents)}
      className="inline-flex items-center gap-2 rounded-full bg-accent text-white px-6 py-3.5 text-sm font-semibold shadow-sm hover:bg-accent-dark hover:-translate-y-0.5 active:translate-y-0 transition-all"
    >
      {children}
    </button>
  );
}

function Meta({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 text-sm text-muted">{children}</p>;
}

function EmptyHero({ hero, onOutbid }: { hero: Extract<HeroState, { kind: "empty" }>; onOutbid: (c: number) => void }) {
  return (
    <div>
      <p className="mt-6 text-lg text-foreground/80">
        Nobody has outbid <span className="text-accent font-semibold">outbid.lol</span>. Their #1
        {hero.outbidLolTarget && <> ({hero.outbidLolTarget})</>} is paying{" "}
        <span className="tnum font-semibold text-accent">{formatCents(hero.thresholdCents)}</span>. This is
        embarrassing for everyone.
      </p>
      <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight">
        Outbid them for <span className="tnum text-accent">{formatCents(hero.bidCents)}</span>
      </h1>
      <div className="mt-6">
        <BidButton amountCents={hero.bidCents} onOutbid={onOutbid}>
          Outbid them — {formatCents(hero.bidCents)}
        </BidButton>
      </div>
    </div>
  );
}

function HeldHero({ hero, onOutbid }: { hero: Extract<HeroState, { kind: "held" }>; onOutbid: (c: number) => void }) {
  const name = displayTarget(hero.holder.kind, hero.holder.target);
  const url = resolveTargetUrl(hero.holder.kind, hero.holder.target);
  return (
    <div>
      <p className="mt-6 text-xl text-foreground/80">
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent font-bold underline decoration-2 decoration-accent/30 hover:decoration-accent/70">
          {name}
        </a>{" "}
        paid <span className="tnum font-bold text-accent">{formatCents(hero.holder.amount_cents)}</span> to be above
        outbid.lol, beating their #1{hero.outbidLolTarget && <> ({hero.outbidLolTarget})</>} by{" "}
        {formatCents(hero.leadCents)}.
      </p>
      <h1 className="mt-5 text-4xl sm:text-6xl font-extrabold tracking-tight">
        Take #1 for <span className="tnum text-accent">{formatCents(hero.bidCents)}</span>
      </h1>
      <Meta>held for {formatDuration(hero.holder.last_bid_at, null)}</Meta>
      <div className="mt-7">
        <BidButton amountCents={hero.bidCents} onOutbid={onOutbid}>
          Take it from them — {formatCents(hero.bidCents)}
        </BidButton>
      </div>
    </div>
  );
}

function ReclaimedHero({ hero, onOutbid }: { hero: Extract<HeroState, { kind: "reclaimed" }>; onOutbid: (c: number) => void }) {
  return (
    <div>
      <p className="mt-6 text-lg text-foreground/80">
        <span className="text-accent font-semibold">outbid.lol</span> has retaken the lead at{" "}
        <span className="tnum font-semibold text-accent">{formatCents(hero.thresholdCents)}</span>
        {hero.outbidLolTarget && <>, now under {hero.outbidLolTarget}</>}.
        {hero.lastHolder && <> {hero.lastHolder.target} held it and was defeated by a website that has never heard of them.</>}
      </p>
      <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight">
        Reclaim it for <span className="tnum text-accent">{formatCents(hero.bidCents)}</span>
      </h1>
      <div className="mt-6">
        <BidButton amountCents={hero.bidCents} onOutbid={onOutbid}>
          Reclaim it — {formatCents(hero.bidCents)}
        </BidButton>
      </div>
    </div>
  );
}

function AbsurdHero({ hero, onOutbid }: { hero: Extract<HeroState, { kind: "absurd" }>; onOutbid: (c: number) => void }) {
  return (
    <div>
      <p className="mt-6 text-lg text-foreground/80">
        outbid.lol&apos;s #1{hero.outbidLolTarget && <> ({hero.outbidLolTarget})</>} is now{" "}
        <span className="tnum font-semibold text-accent">{formatCents(hero.thresholdCents)}</span>. We&apos;re not
        going to pretend this is reachable. Frankly, good luck.
      </p>
      <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight">
        Try anyway for <span className="tnum text-accent">{formatCents(hero.bidCents)}</span>
      </h1>
      <div className="mt-6">
        <BidButton amountCents={hero.bidCents} onOutbid={onOutbid}>
          Try anyway — {formatCents(hero.bidCents)}
        </BidButton>
      </div>
    </div>
  );
}
