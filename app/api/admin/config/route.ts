import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";

const schema = z.object({
  manualTopDollars: z.number().nullable().optional(),
  absurdCeilingDollars: z.number().positive().optional(),
  trackerEnabled: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid config" }, { status: 400 });

  const update: Record<string, unknown> = {};
  if (parsed.data.manualTopDollars !== undefined) {
    update.manual_top_cents =
      parsed.data.manualTopDollars == null ? null : Math.round(parsed.data.manualTopDollars * 100);
  }
  if (parsed.data.absurdCeilingDollars !== undefined) {
    update.absurd_ceiling_cents = Math.round(parsed.data.absurdCeilingDollars * 100);
  }
  if (parsed.data.trackerEnabled !== undefined) {
    update.tracker_enabled = parsed.data.trackerEnabled;
  }

  const db = supabaseAdmin();
  const { error } = await db.from("config").update(update).eq("id", 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
