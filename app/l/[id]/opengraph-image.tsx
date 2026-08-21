import { ImageResponse } from "next/og";
import { supabaseAdmin } from "@/lib/supabase/server";
import { previewRank } from "@/lib/rank";
import { formatCents, displayTarget } from "@/lib/format";
import type { Listing } from "@/lib/types";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "outbidoutbid.lol listing";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = supabaseAdmin();
  const { data: listing } = await db.from("listings").select("*").eq("id", id).maybeSingle<Listing>();

  const name = listing ? displayTarget(listing.kind, listing.target) : "outbidoutbid.lol";
  const amount = listing ? formatCents(listing.amount_cents) : "";
  const rank = listing ? await previewRank(listing.amount_cents, listing.id) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#fffdf9",
          color: "#241f1a",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 32, fontWeight: 800, marginBottom: 24, color: "#e2653f" }}>
          {rank != null ? `#${rank} on outbidoutbid.lol` : "outbidoutbid.lol"}
        </div>
        <div style={{ fontSize: 56, fontWeight: 700, maxWidth: 1000 }}>{name}</div>
        <div style={{ fontSize: 120, fontWeight: 800, marginTop: 20, color: "#e2653f" }}>{amount}</div>
      </div>
    ),
    { ...size }
  );
}
