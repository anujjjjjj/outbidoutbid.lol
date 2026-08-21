import { NextRequest, NextResponse } from "next/server";
import { previewRank } from "@/lib/rank";

export async function GET(req: NextRequest) {
  const amountParam = req.nextUrl.searchParams.get("amountDollars");
  const amount = Number(amountParam);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "invalid amount" }, { status: 400 });
  }
  const rank = await previewRank(Math.round(amount * 100));
  return NextResponse.json({ rank });
}
