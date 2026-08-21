import { NextRequest, NextResponse } from "next/server";
import { getLivePage } from "@/lib/board";

export async function GET(req: NextRequest) {
  const page = Math.max(1, parseInt(req.nextUrl.searchParams.get("page") ?? "1", 10) || 1);
  const { listings, total } = await getLivePage(page);
  return NextResponse.json({ listings, total, page });
}
