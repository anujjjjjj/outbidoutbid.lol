import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { polar } from "@/lib/polar";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = supabaseAdmin();

  const { data: bid } = await db
    .from("bids")
    .select("polar_order_id, amount_cents")
    .eq("listing_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ polar_order_id: string; amount_cents: number }>();

  if (bid) {
    try {
      await polar().refunds.create({
        orderId: bid.polar_order_id,
        reason: "customer_request",
        amount: bid.amount_cents,
      });
    } catch (err) {
      console.error("refund failed for listing", id, err);
      return NextResponse.json({ error: "Refund failed — listing not rejected." }, { status: 500 });
    }
  }

  const { error } = await db.from("listings").update({ status: "refunded" }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
