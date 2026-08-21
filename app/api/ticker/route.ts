import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { displayTarget } from "@/lib/format";

/** Last five bids, for the header ticker. Reads via the service role so we don't need to
 * expose the `bids` table (with its Polar checkout ids) through the public anon key. */
export async function GET() {
  const db = supabaseAdmin();
  const { data } = await db
    .from("bids")
    .select("id, amount_cents, created_at, listing:listings(kind, target)")
    .order("created_at", { ascending: false })
    .limit(5)
    .returns<{ id: string; amount_cents: number; created_at: string; listing: { kind: "url" | "handle"; target: string } | null }[]>();

  const items = (data ?? []).map((bid) => ({
    id: bid.id,
    kind: "bid" as const,
    label: bid.listing ? displayTarget(bid.listing.kind, bid.listing.target) : "a bid",
    amountCents: bid.amount_cents,
  }));

  return NextResponse.json({ items });
}
