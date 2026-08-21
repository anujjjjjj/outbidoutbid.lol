import { ImageResponse } from "next/og";
import { computeHeroState } from "@/lib/hero";
import { formatCents, displayTarget } from "@/lib/format";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "outbidoutbid.lol";

export default async function Image() {
  const { state } = await computeHeroState();

  let headline = "Nobody has outbid outbid.lol";
  let amount = formatCents(state.thresholdCents);
  let sub = "Their #1 is winning. For now.";

  if (state.kind === "held") {
    headline = `${displayTarget(state.holder.kind, state.holder.target)} has outbid outbid.lol`;
    amount = formatCents(state.holder.amount_cents);
    sub = `Beating their #1 by ${formatCents(state.leadCents)}`;
  } else if (state.kind === "reclaimed") {
    headline = "outbid.lol has retaken the lead";
    amount = formatCents(state.thresholdCents);
    sub = "A website that has never heard of anyone, winning anyway";
  } else if (state.kind === "absurd") {
    headline = "outbid.lol's #1 is now absurd";
    amount = formatCents(state.thresholdCents);
    sub = "We're not going to pretend this is reachable";
  }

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
        <div style={{ display: "flex", fontSize: 32, fontWeight: 800, marginBottom: 24 }}>
          outbid<span style={{ color: "#e2653f" }}>outbid</span>.lol
        </div>
        <div style={{ fontSize: 44, fontWeight: 700, maxWidth: 1000 }}>{headline}</div>
        <div style={{ fontSize: 120, fontWeight: 800, marginTop: 20, color: "#e2653f" }}>{amount}</div>
        <div style={{ fontSize: 28, color: "#8a8078", marginTop: 16 }}>{sub}</div>
      </div>
    ),
    { ...size }
  );
}
