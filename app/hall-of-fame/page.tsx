import type { Metadata } from "next";
import { supabaseAdmin } from "@/lib/supabase/server";
import { formatCents, formatDuration, displayTarget } from "@/lib/format";

export const metadata: Metadata = {
  title: "Hall of fame — outbidoutbid.lol",
  description: "Every past hero, what they paid, how long they lasted, how they fell.",
};

export const revalidate = 60;

interface ReignRow {
  id: string;
  amount_cents: number;
  started_at: string;
  ended_at: string | null;
  ended_reason: "outbid_by_user" | "outbid_by_outbidlol" | null;
  listing: { kind: "url" | "handle"; target: string } | null;
}

function causeOfDeath(reason: ReignRow["ended_reason"]): string {
  if (reason === "outbid_by_outbidlol") return "Defeated by outbid.lol";
  if (reason === "outbid_by_user") return "Outbid by another user";
  return "Still reigning";
}

function causeCls(reason: ReignRow["ended_reason"]): string {
  if (reason === "outbid_by_outbidlol") return "bg-danger/10 text-danger";
  if (reason === "outbid_by_user") return "bg-accent-tint text-accent-dark";
  return "bg-live/10 text-live";
}

export default async function HallOfFamePage() {
  const db = supabaseAdmin();
  const { data } = await db
    .from("reigns")
    .select("id, amount_cents, started_at, ended_at, ended_reason, listing:listings(kind, target)")
    .order("started_at", { ascending: false })
    .returns<ReignRow[]>();

  const reigns = data ?? [];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold tracking-tight mb-2">🏆 Hall of fame</h1>
      <p className="text-muted mb-8">Everyone who paid four figures to briefly be above a website.</p>

      {reigns.length === 0 ? (
        <p className="text-muted">Nobody has claimed the hero slot yet. Someone will.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {reigns.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-border bg-surface px-5 py-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-semibold">{r.listing ? displayTarget(r.listing.kind, r.listing.target) : "unknown"}</p>
                <p className="text-sm text-muted tnum">
                  {formatCents(r.amount_cents)} · held for {formatDuration(r.started_at, r.ended_at)}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${causeCls(r.ended_reason)}`}>
                {causeOfDeath(r.ended_reason)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
