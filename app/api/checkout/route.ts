import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { polar } from "@/lib/polar";
import { getCurrentThreshold } from "@/lib/threshold";
import { belowFloor, parseTarget } from "@/lib/target";
import { rateLimit } from "@/lib/ratelimit";
import { scrapeMetadata } from "@/lib/scrape";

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

  const productId = process.env.POLAR_PRODUCT_ID;
  if (!productId) {
    console.error("checkout: POLAR_PRODUCT_ID is not set");
    return NextResponse.json({ error: "Couldn't reach checkout. Try again in a moment." }, { status: 502 });
  }

  try {
    const checkout = await polar().checkouts.create({
      products: [productId],
      amount: amountCents,
      metadata: {
        kind: target.kind,
        target: target.target,
        amountCents: String(amountCents),
        thresholdAtBidCents: String(threshold.cents),
        title: metadata?.title ?? "",
        description: metadata?.description ?? "",
        faviconUrl: metadata?.faviconUrl ?? "",
      },
      successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/?success=1&checkout_id={CHECKOUT_ID}`,
      returnUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/?canceled=1`,
    });

    return NextResponse.json({ url: checkout.url });
  } catch (err) {
    console.error("checkout session creation failed:", err);
    return NextResponse.json(
      { error: "Couldn't reach checkout. Try again in a moment." },
      { status: 502 }
    );
  }
}
