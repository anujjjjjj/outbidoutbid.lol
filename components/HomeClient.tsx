"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Hero from "./Hero";
import BidForm, { type BidPrefill } from "./BidForm";
import BoardTable from "./BoardTable";
import Ticker, { type TickerItem } from "./Ticker";
import SuccessBanner from "./SuccessBanner";
import { supabaseBrowser } from "@/lib/supabase/client";
import { formatCents } from "@/lib/format";
import { trackOobEvent } from "@/lib/vemetric";
import type { CurrentThreshold } from "@/lib/threshold";
import type { HeroState, Listing } from "@/lib/types";
import type { VisitorCounts } from "@/lib/vemetric-api";

export interface HomeClientProps {
  initialHero: HeroState;
  initialThreshold: CurrentThreshold;
  initialHourDeltaCents: number | null;
  initialListings: Listing[];
  initialTotal: number;
  page: number;
  pageSize: number;
  live: boolean;
  initialPrefillRaw?: string;
  initialPrefillAmountDollars?: number;
  counts: VisitorCounts;
}

export default function HomeClient(props: HomeClientProps) {
  const [hero, setHero] = useState<HeroState>(props.initialHero);
  const [threshold, setThreshold] = useState<CurrentThreshold>(props.initialThreshold);
  const [hourDeltaCents, setHourDeltaCents] = useState<number | null>(props.initialHourDeltaCents);
  const [listings, setListings] = useState<Listing[]>(props.initialListings);
  const [total, setTotal] = useState(props.initialTotal);
  const [ticker, setTicker] = useState<TickerItem[]>([]);
  const [prefill, setPrefill] = useState<BidPrefill | null>(
    props.initialPrefillRaw
      ? { raw: props.initialPrefillRaw, amountDollars: props.initialPrefillAmountDollars ?? props.initialHero.bidCents / 100, nonce: 1 }
      : null
  );
  const prevHeroKind = useRef(props.initialHero.kind);
  const nonceRef = useRef(props.initialPrefillRaw ? 1 : 0);

  const refetchHero = useCallback(async () => {
    try {
      const res = await fetch("/api/hero");
      if (!res.ok) return;
      const data = await res.json();
      setHero(data.state);
      setThreshold(data.threshold);
      setHourDeltaCents(data.hourDeltaCents);
    } catch {
      // stale UI beats a crashed one
    }
  }, []);

  const refetchBoard = useCallback(async () => {
    try {
      const res = await fetch(`/api/board?page=${props.page}`);
      if (!res.ok) return;
      const data = await res.json();
      setListings(data.listings);
      setTotal(data.total);
    } catch {
      // ignore
    }
  }, [props.page]);

  const refetchTicker = useCallback(async () => {
    try {
      const res = await fetch("/api/ticker");
      if (!res.ok) return;
      const data = await res.json();
      setTicker((prev) => {
        const bidItems: TickerItem[] = data.items;
        const trackerItems = prev.filter((i) => i.kind === "tracker");
        return [...bidItems, ...trackerItems].slice(0, 8);
      });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch from an external API on mount
    refetchTicker();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (hero.kind !== prevHeroKind.current) {
      if (hero.kind === "held") trackOobEvent("hero_claimed", { amountCents: hero.bidCents - 100 });
      if (hero.kind === "reclaimed") trackOobEvent("hero_lost_to_outbidlol", { thresholdCents: hero.thresholdCents });
      prevHeroKind.current = hero.kind;
    }
  }, [hero]);

  useEffect(() => {
    const supabase = supabaseBrowser();

    const channel = supabase
      .channel("home-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "outbid_snapshots" }, (payload) => {
        const amountCents = payload.new.amount_cents as number;
        setTicker((prev) => [
          { id: `snap-${payload.new.id}`, kind: "tracker" as const, label: "outbid.lol", amountCents },
          ...prev,
        ].slice(0, 8));
        refetchHero();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "config" }, () => {
        refetchHero();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "reigns" }, () => {
        refetchHero();
      });

    if (props.live) {
      channel.on("postgres_changes", { event: "*", schema: "public", table: "listings" }, () => {
        refetchBoard();
        refetchHero();
        refetchTicker();
      });
    }

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.live]);

  const openBid = useCallback((amountCents: number, raw?: string) => {
    nonceRef.current += 1;
    setPrefill({ raw: raw ?? "", amountDollars: Math.round(amountCents) / 100, nonce: nonceRef.current });
  }, []);

  let staleNotice: string | null = null;
  if (threshold.isStale && threshold.staleMinutes != null) {
    staleNotice = `Last confirmed ${threshold.staleMinutes} minute${threshold.staleMinutes === 1 ? "" : "s"} ago.`;
  }
  if (hourDeltaCents != null && hourDeltaCents !== 0 && !threshold.isStale) {
    const verb = hourDeltaCents > 0 ? "rose" : "fell";
    const note = `Their #1 ${verb} ${formatCents(Math.abs(hourDeltaCents))} in the last hour.`;
    staleNotice = staleNotice ? `${staleNotice} ${note}` : note;
  }

  return (
    <>
      <SuccessBanner />
      <Hero hero={hero} staleNotice={staleNotice} onOutbid={(cents) => openBid(cents)} counts={props.counts} />
      <Ticker items={ticker} />
      <BidForm prefill={prefill} defaultAmountDollars={hero.bidCents / 100} />
      <BoardTable
        listings={listings}
        rankOffset={(props.page - 1) * props.pageSize}
        onClaim={(raw, amountDollars) => {
          nonceRef.current += 1;
          setPrefill({ raw, amountDollars, nonce: nonceRef.current });
        }}
      />
      {total > props.pageSize && (
        <div className="max-w-3xl mx-auto px-4 pb-10 flex gap-4 text-sm">
          {props.page > 1 && (
            <a href={`/?page=${props.page - 1}`} className="underline">
              ← previous
            </a>
          )}
          <span className="text-muted tnum">
            page {props.page} of {Math.ceil(total / props.pageSize)}
          </span>
          {props.page * props.pageSize < total && (
            <a href={`/?page=${props.page + 1}`} className="underline">
              next →
            </a>
          )}
        </div>
      )}
    </>
  );
}
