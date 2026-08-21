import { supabaseAdmin } from "./supabase/server";

export interface ListingCpc {
  id: string;
  displayName: string;
  amountCents: number;
  clicks: number;
  cpcCents: number | null;
}

export interface SiteStats {
  totalBids: number;
  totalRevenueCents: number;
  currentBoardValueCents: number;
  listingsLive: number;
  listingsByCpc: ListingCpc[];
  avgReignMinutes: number | null;
  longestReignMinutes: number | null;
  outbidLolReclaims: number;
  snapshotHistory: { amountCents: number; capturedAt: string }[];
}

export async function getSiteStats(): Promise<SiteStats> {
  const db = supabaseAdmin();

  const [{ data: bids }, { data: listings }, { data: reigns }, { data: snapshots }] = await Promise.all([
    db.from("bids").select("amount_cents"),
    db.from("listings").select("id, kind, target, amount_cents, clicks").eq("status", "live"),
    db.from("reigns").select("started_at, ended_at, ended_reason"),
    db
      .from("outbid_snapshots")
      .select("amount_cents, captured_at")
      .order("captured_at", { ascending: false })
      .limit(200),
  ]);

  const totalBids = bids?.length ?? 0;
  const totalRevenueCents = (bids ?? []).reduce((sum, b) => sum + b.amount_cents, 0);
  const currentBoardValueCents = (listings ?? []).reduce((sum, l) => sum + l.amount_cents, 0);

  const listingsByCpc: ListingCpc[] = (listings ?? [])
    .map((l) => ({
      id: l.id,
      displayName: l.kind === "handle" ? `@${l.target}` : l.target,
      amountCents: l.amount_cents,
      clicks: l.clicks,
      cpcCents: l.clicks > 0 ? Math.round(l.amount_cents / l.clicks) : null,
    }))
    .sort((a, b) => {
      if (a.cpcCents == null) return 1;
      if (b.cpcCents == null) return -1;
      return a.cpcCents - b.cpcCents;
    });

  const ended = (reigns ?? []).filter((r) => r.ended_at);
  const durationsMin = ended.map(
    (r) => (new Date(r.ended_at!).getTime() - new Date(r.started_at).getTime()) / 60000
  );
  const avgReignMinutes = durationsMin.length
    ? durationsMin.reduce((a, b) => a + b, 0) / durationsMin.length
    : null;
  const longestReignMinutes = durationsMin.length ? Math.max(...durationsMin) : null;
  const outbidLolReclaims = (reigns ?? []).filter((r) => r.ended_reason === "outbid_by_outbidlol").length;

  const snapshotHistory = (snapshots ?? [])
    .map((s) => ({ amountCents: s.amount_cents, capturedAt: s.captured_at }))
    .reverse();

  return {
    totalBids,
    totalRevenueCents,
    currentBoardValueCents,
    listingsLive: listings?.length ?? 0,
    listingsByCpc,
    avgReignMinutes,
    longestReignMinutes,
    outbidLolReclaims,
    snapshotHistory,
  };
}
