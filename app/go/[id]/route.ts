import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/ratelimit";
import { resolveTargetUrl } from "@/lib/format";
import type { Listing } from "@/lib/types";

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ip = clientIp(req);

  const db = supabaseAdmin();
  const { data: listing } = await db
    .from("listings")
    .select("*")
    .eq("id", id)
    .eq("status", "live")
    .maybeSingle<Listing>();

  if (!listing) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  const { success } = await rateLimit("click", `${ip}:${id}`, 1, 30);
  if (success) {
    await db
      .from("listings")
      .update({ clicks: listing.clicks + 1 })
      .eq("id", id);
  }

  const target = resolveTargetUrl(listing.kind, listing.target);
  const url = new URL(target);
  url.searchParams.set("utm_source", "outbidoutbid");

  return NextResponse.redirect(url.toString());
}
