import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getCurrentThreshold } from "@/lib/threshold";
import { previewRank } from "@/lib/rank";
import { claimHero } from "@/lib/reign";
import { sendJustMissedEmail, sendReceiptEmail } from "@/lib/email";
import type { Listing } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Fulfilment happens ONLY here, never on the success redirect (people close tabs).
 * Stripe retries webhooks, so this must be idempotent on stripe_session_id.
 */
export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = await req.text();

  if (!signature || !secret) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    return NextResponse.json({ error: `Webhook signature verification failed` }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const db = supabaseAdmin();

  const { data: existingBid } = await db
    .from("bids")
    .select("id")
    .eq("stripe_session_id", session.id)
    .maybeSingle<{ id: string }>();
  if (existingBid) {
    return NextResponse.json({ received: true, idempotent: true });
  }

  const meta = session.metadata ?? {};
  const kind = meta.kind as "url" | "handle" | undefined;
  const target = meta.target;
  const amountCents = parseInt(meta.amountCents ?? "0", 10);
  const thresholdAtBidCents = parseInt(meta.thresholdAtBidCents ?? "0", 10);
  const email = session.customer_details?.email ?? null;

  if (!kind || !target || !amountCents) {
    console.error("webhook: missing metadata on session", session.id);
    return NextResponse.json({ received: true, error: "missing metadata" });
  }

  const { data: existingListing } = await db
    .from("listings")
    .select("*")
    .eq("target", target)
    .maybeSingle<Listing>();

  let listing: Listing;
  if (existingListing) {
    const nextStatus =
      existingListing.status === "removed" || existingListing.status === "refunded"
        ? "pending"
        : existingListing.status;
    const { data: updated } = await db
      .from("listings")
      .update({
        amount_cents: amountCents,
        last_bid_at: new Date().toISOString(),
        status: nextStatus,
        email: email ?? existingListing.email,
      })
      .eq("id", existingListing.id)
      .select("*")
      .single<Listing>();
    listing = updated!;
  } else {
    const { data: inserted } = await db
      .from("listings")
      .insert({
        kind,
        target,
        amount_cents: amountCents,
        status: "pending",
        email,
        title: meta.title || null,
        description: meta.description || null,
        favicon_url: meta.faviconUrl || null,
      })
      .select("*")
      .single<Listing>();
    listing = inserted!;
  }

  await db.from("bids").insert({
    listing_id: listing.id,
    amount_cents: amountCents,
    beat_threshold: false, // set below once we know
    threshold_at_bid: thresholdAtBidCents,
    stripe_session_id: session.id,
  });

  const liveThreshold = await getCurrentThreshold();
  const beatThreshold = listing.status === "live" && amountCents > liveThreshold.cents;

  if (beatThreshold) {
    await db.from("bids").update({ beat_threshold: true }).eq("stripe_session_id", session.id);
    await claimHero(listing);
  } else if (amountCents > thresholdAtBidCents && listing.status === "live" && email) {
    // They aimed to beat it, but the threshold moved during checkout.
    const rank = await previewRank(amountCents, listing.id);
    await sendJustMissedEmail({ to: email, editToken: listing.edit_token, rank, amountCents });
  }

  if (email) {
    const rank = await previewRank(amountCents, listing.id);
    await sendReceiptEmail({ to: email, rank, amountCents, editToken: listing.edit_token });
  }

  return NextResponse.json({ received: true });
}
