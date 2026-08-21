import { NextRequest, NextResponse } from "next/server";
import { validateEvent, WebhookVerificationError } from "@polar-sh/sdk/webhooks";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getCurrentThreshold } from "@/lib/threshold";
import { previewRank } from "@/lib/rank";
import { claimHero } from "@/lib/reign";
import { sendJustMissedEmail, sendReceiptEmail } from "@/lib/email";
import type { Listing } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Fulfilment happens ONLY here, never on the success redirect (people close tabs).
 * Polar retries webhooks, so this must be idempotent on polar_checkout_id.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Missing secret" }, { status: 400 });
  }

  const rawBody = await req.text();

  let event;
  try {
    // validateEvent normalizes headers with Object.keys(), which returns nothing
    // useful for a Fetch API Headers instance — must flatten to a plain object first.
    event = validateEvent(rawBody, Object.fromEntries(req.headers), secret);
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      return NextResponse.json({ error: "Webhook signature verification failed" }, { status: 403 });
    }
    throw err;
  }

  if (event.type !== "order.paid") {
    return NextResponse.json({ received: true });
  }

  const order = event.data;
  const db = supabaseAdmin();

  const { data: existingBid } = await db
    .from("bids")
    .select("id")
    .eq("polar_checkout_id", order.checkoutId)
    .maybeSingle<{ id: string }>();
  if (existingBid) {
    return NextResponse.json({ received: true, idempotent: true });
  }

  const meta = order.metadata ?? {};
  const kind = meta.kind as "url" | "handle" | undefined;
  const target = meta.target as string | undefined;
  const amountCents = parseInt(String(meta.amountCents ?? "0"), 10);
  const thresholdAtBidCents = parseInt(String(meta.thresholdAtBidCents ?? "0"), 10);
  const email = order.customer?.email ?? null;

  if (!kind || !target || !amountCents) {
    console.error("webhook: missing metadata on order", order.id);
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
        title: (meta.title as string) || null,
        description: (meta.description as string) || null,
        favicon_url: (meta.faviconUrl as string) || null,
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
    polar_checkout_id: order.checkoutId,
    polar_order_id: order.id,
  });

  const liveThreshold = await getCurrentThreshold();
  const beatThreshold = listing.status === "live" && amountCents > liveThreshold.cents;

  if (beatThreshold) {
    await db.from("bids").update({ beat_threshold: true }).eq("polar_checkout_id", order.checkoutId);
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
