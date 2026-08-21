import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { previewRank } from "@/lib/rank";

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (!sessionId) return NextResponse.json({ error: "missing session_id" }, { status: 400 });

  const db = supabaseAdmin();
  const { data: bid } = await db
    .from("bids")
    .select("amount_cents, beat_threshold, threshold_at_bid, listing:listings(id, status)")
    .eq("stripe_session_id", sessionId)
    .maybeSingle<{
      amount_cents: number;
      beat_threshold: boolean;
      threshold_at_bid: number | null;
      listing: { id: string; status: string } | null;
    }>();

  if (!bid || !bid.listing) {
    return NextResponse.json({ found: false });
  }

  const rank = await previewRank(bid.amount_cents, bid.listing.id);
  const justMissed =
    !bid.beat_threshold && bid.threshold_at_bid != null && bid.amount_cents > bid.threshold_at_bid;

  return NextResponse.json({
    found: true,
    rank,
    amountCents: bid.amount_cents,
    beatThreshold: bid.beat_threshold,
    justMissed,
  });
}
