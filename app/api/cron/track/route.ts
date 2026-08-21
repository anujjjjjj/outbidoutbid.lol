import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { scrapeOutbidTop } from "@/lib/tracker";
import { settleReignAgainstThreshold } from "@/lib/reign";
import type { Config } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Runs every 5 minutes. Defensive by design: a scrape failure logs the error and
 * leaves the last good value in place — it must never zero out the homepage.
 * Manual override in `config.manual_top_cents` always wins over live scrapes.
 */
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = supabaseAdmin();
  const { data: config } = await db.from("config").select("*").eq("id", 1).maybeSingle<Config>();

  if (config && !config.tracker_enabled) {
    return NextResponse.json({ skipped: "tracker disabled" });
  }

  try {
    const result = await scrapeOutbidTop();

    await db.from("outbid_snapshots").insert({
      amount_cents: result.amountCents,
      target: result.target,
      source: "scrape",
    });

    await db
      .from("config")
      .update({ last_scrape_ok: true, last_scrape_at: new Date().toISOString(), last_scrape_error: null })
      .eq("id", 1);

    // If there's a manual override in place, that's still the authoritative threshold —
    // don't settle reigns against a scrape value the site isn't even using.
    if (!config?.manual_top_cents) {
      await settleReignAgainstThreshold(result.amountCents);
    }

    return NextResponse.json({ ok: true, amountCents: result.amountCents, target: result.target });
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown scrape error";
    console.error("tracker scrape failed:", message);

    await db
      .from("config")
      .update({ last_scrape_ok: false, last_scrape_at: new Date().toISOString(), last_scrape_error: message })
      .eq("id", 1);

    // Deliberately no snapshot insert, no reign settlement — cached value keeps serving.
    return NextResponse.json({ ok: false, error: message }, { status: 200 });
  }
}
