import { supabaseAdmin } from "./supabase/server";
import { displayTarget } from "./format";
import type { Config } from "./types";

const STALE_MS = 30 * 60 * 1000;

export interface CurrentThreshold {
  cents: number;
  capturedAt: string | null;
  isManual: boolean;
  isStale: boolean;
  staleMinutes: number | null;
  /** outbid.lol's current #1 listing, e.g. "trycodus.com" — null under a manual override, which doesn't track who holds it. */
  target: string | null;
}

/** The live "their #1" number: manual override wins, else the latest snapshot. */
export async function getCurrentThreshold(): Promise<CurrentThreshold> {
  const db = supabaseAdmin();

  const { data: config } = await db
    .from("config")
    .select("*")
    .eq("id", 1)
    .maybeSingle<Config>();

  if (config?.manual_top_cents != null) {
    return {
      cents: config.manual_top_cents,
      capturedAt: config.last_scrape_at ?? null,
      isManual: true,
      isStale: false,
      staleMinutes: null,
      target: null,
    };
  }

  const { data: snapshot } = await db
    .from("outbid_snapshots")
    .select("amount_cents, captured_at, target")
    .order("captured_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ amount_cents: number; captured_at: string; target: string | null }>();

  if (!snapshot) {
    // No snapshot yet at all — fall back to the reference figure from the brief.
    return {
      cents: 100800,
      capturedAt: null,
      isManual: false,
      isStale: true,
      staleMinutes: null,
      target: null,
    };
  }

  const ageMs = Date.now() - new Date(snapshot.captured_at).getTime();
  const isStale = ageMs > STALE_MS;

  return {
    cents: snapshot.amount_cents,
    capturedAt: snapshot.captured_at,
    isManual: false,
    isStale,
    staleMinutes: isStale ? Math.round(ageMs / 60000) : null,
    target: snapshot.target ? displayTarget("url", snapshot.target) : null,
  };
}

/** "Their #1 rose $192 in the last hour" — null if we don't have an hour-old snapshot yet. */
export async function getHourDeltaCents(): Promise<number | null> {
  const db = supabaseAdmin();
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const [{ data: latest }, { data: hourAgo }] = await Promise.all([
    db
      .from("outbid_snapshots")
      .select("amount_cents")
      .order("captured_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ amount_cents: number }>(),
    db
      .from("outbid_snapshots")
      .select("amount_cents")
      .lte("captured_at", oneHourAgo)
      .order("captured_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ amount_cents: number }>(),
  ]);

  if (!latest || !hourAgo) return null;
  return latest.amount_cents - hourAgo.amount_cents;
}

export async function getAbsurdCeiling(): Promise<number> {
  const db = supabaseAdmin();
  const { data } = await db.from("config").select("absurd_ceiling_cents").eq("id", 1).maybeSingle<{
    absurd_ceiling_cents: number;
  }>();
  return data?.absurd_ceiling_cents ?? 250000;
}
