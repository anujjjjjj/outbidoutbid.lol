import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = supabaseAdmin();

  const { data: bid } = await db
    .from("bids")
    .select("stripe_session_id")
    .eq("listing_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ stripe_session_id: string }>();

  if (bid) {
    try {
      const session = await stripe().checkout.sessions.retrieve(bid.stripe_session_id);
      if (typeof session.payment_intent === "string") {
        await stripe().refunds.create({ payment_intent: session.payment_intent });
      }
    } catch (err) {
      console.error("refund failed for listing", id, err);
      return NextResponse.json({ error: "Refund failed — listing not rejected." }, { status: 500 });
    }
  }

  const { error } = await db.from("listings").update({ status: "refunded" }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
