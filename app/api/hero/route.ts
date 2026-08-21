import { NextResponse } from "next/server";
import { computeHeroState } from "@/lib/hero";
import { getHourDeltaCents } from "@/lib/threshold";

export async function GET() {
  const [{ state, threshold }, hourDeltaCents] = await Promise.all([
    computeHeroState(),
    getHourDeltaCents(),
  ]);
  return NextResponse.json({ state, threshold, hourDeltaCents });
}
