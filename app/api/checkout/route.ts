import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { stripe } from "@/lib/stripe";
import { getCurrentThreshold } from "@/lib/threshold";
import { belowFloor, parseTarget } from "@/lib/target";
import { rateLimit } from "@/lib/ratelimit";
import { scrapeMetadata } from "@/lib/scrape";
import { displayTarget, resolveTargetUrl } from "@/lib/format";

const bodySchema = z.object({
  raw: z.string().min(1).max(200),
  amountDollars: z.number().finite().positive(),
});

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const { success } = await rateLimit("checkout", ip, 12, 600);
  if (!success) {
    return NextResponse.json(
      { error: "Too many attempts. Take a breath and try again in a bit." },
      { status: 429 }
    );
  }

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "That didn't look like a valid bid." }, { status: 400 });
  }

  const amountCents = Math.round(parsed.data.amountDollars * 100);
  if (belowFloor(amountCents)) {
    return NextResponse.json({ error: "Minimum is $1." }, { status: 400 });
  }

  const target = parseTarget(parsed.data.raw);
  if (!target) {
    return NextResponse.json(
      { error: "Enter a URL like example.com or a handle like @example." },
      { status: 400 }
    );
  }

  const [threshold, metadata] = await Promise.all([
    getCurrentThreshold(),
    target.kind === "url" ? scrapeMetadata(target.target) : Promise.resolve(null),
  ]);

  const displayName =
    metadata?.title || (target.kind === "url" ? displayTarget("url", target.target) : displayTarget("handle", target.target));

  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: amountCents,
            product_data: {
              name: `outbidoutbid.lol listing: ${displayName}`,
              description: `A spot on the leaderboard for ${resolveTargetUrl(target.kind, target.target)}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        kind: target.kind,
        target: target.target,
        amountCents: String(amountCents),
        thresholdAtBidCents: String(threshold.cents),
        title: metadata?.title ?? "",
        description: metadata?.description ?? "",
        faviconUrl: metadata?.faviconUrl ?? "",
      },
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/?success=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/?canceled=1`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("checkout session creation failed:", err);
    return NextResponse.json(
      { error: "Couldn't reach checkout. Try again in a moment." },
      { status: 502 }
    );
  }
}
