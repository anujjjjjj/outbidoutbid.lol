"use client";

import { useState } from "react";
import { formatCents, displayTarget } from "@/lib/format";
import type { Config, Listing } from "@/lib/types";

export default function AdminPanel({
  pending,
  config,
  thresholdCents,
}: {
  pending: Listing[];
  config: Config;
  thresholdCents: number;
}) {
  const sorted = [...pending].sort((a, b) => {
    const aHero = a.amount_cents > thresholdCents;
    const bHero = b.amount_cents > thresholdCents;
    if (aHero !== bHero) return aHero ? -1 : 1;
    return a.created_at.localeCompare(b.created_at);
  });
  const [items, setItems] = useState(sorted);
  const [manualTop, setManualTop] = useState(
    config.manual_top_cents != null ? String(config.manual_top_cents / 100) : ""
  );
  const [ceiling, setCeiling] = useState(String(config.absurd_ceiling_cents / 100));
  const [trackerEnabled, setTrackerEnabled] = useState(config.tracker_enabled);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  async function approve(id: string) {
    const res = await fetch(`/api/admin/listings/${id}/approve`, { method: "POST" });
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== id));
  }

  async function reject(id: string) {
    if (!confirm("Reject and fully refund this listing?")) return;
    const res = await fetch(`/api/admin/listings/${id}/reject`, { method: "POST" });
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== id));
    else alert("Refund failed — check Stripe.");
  }

  async function saveConfig() {
    setSaveStatus("Saving…");
    const res = await fetch("/api/admin/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        manualTopDollars: manualTop.trim() === "" ? null : Number(manualTop),
        absurdCeilingDollars: Number(ceiling),
        trackerEnabled,
      }),
    });
    setSaveStatus(res.ok ? "Saved." : "Failed to save.");
  }

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h2 className="text-lg font-bold mb-3">Threshold & config</h2>
        <div className="flex flex-col gap-3 max-w-sm">
          <label className="text-sm font-medium">
            Manual override for outbid.lol&apos;s #1 (dollars, blank = use scraper)
            <input
              value={manualTop}
              onChange={(e) => setManualTop(e.target.value)}
              placeholder="e.g. 1200"
              className="w-full rounded-xl border-2 border-border-strong bg-surface px-3 py-2 mt-1 tnum outline-none focus:border-accent"
            />
          </label>
          <label className="text-sm font-medium">
            Absurd ceiling (dollars)
            <input
              value={ceiling}
              onChange={(e) => setCeiling(e.target.value)}
              className="w-full rounded-xl border-2 border-border-strong bg-surface px-3 py-2 mt-1 tnum outline-none focus:border-accent"
            />
          </label>
          <label className="text-sm font-medium flex items-center gap-2">
            <input
              type="checkbox"
              checked={trackerEnabled}
              onChange={(e) => setTrackerEnabled(e.target.checked)}
              className="accent-accent"
            />
            Tracker enabled
          </label>
          <button
            onClick={saveConfig}
            className="self-start rounded-full bg-accent text-white px-5 py-2 text-sm font-semibold hover:bg-accent-dark transition-colors"
          >
            Save
          </button>
          {saveStatus && <span className="text-sm text-muted">{saveStatus}</span>}
        </div>
        <p className="text-sm text-muted mt-3">
          Last scrape: {config.last_scrape_ok ? "ok" : "failed"}
          {config.last_scrape_at ? ` · ${new Date(config.last_scrape_at).toLocaleString()}` : ""}
          {config.last_scrape_error ? ` · ${config.last_scrape_error}` : ""}
        </p>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3">Pending listings ({items.length})</h2>
        {items.length === 0 ? (
          <p className="text-muted">Nothing waiting.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((l) => {
              const claimsHero = l.amount_cents > thresholdCents;
              return (
              <div key={l.id} className={`rounded-2xl border p-4 flex items-center justify-between gap-4 ${claimsHero ? "border-accent border-2 bg-accent-tint" : "border-border bg-surface"}`}>
                <div>
                  {claimsHero && (
                    <p className="text-xs font-bold text-accent-dark uppercase tracking-wide mb-1">
                      Would claim the hero — approve first
                    </p>
                  )}
                  <p className="font-semibold">{displayTarget(l.kind, l.target)}</p>
                  {l.description && <p className="text-sm text-muted">{l.description}</p>}
                  <p className="text-sm tnum">{formatCents(l.amount_cents)} · {l.email ?? "no email"}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => approve(l.id)} className="rounded-full bg-accent text-white px-3 py-1.5 text-sm font-semibold hover:bg-accent-dark transition-colors">
                    Approve
                  </button>
                  <button onClick={() => reject(l.id)} className="rounded-full border-2 border-border-strong px-3 py-1.5 text-sm font-semibold hover:border-danger hover:text-danger transition-colors">
                    Reject & refund
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
