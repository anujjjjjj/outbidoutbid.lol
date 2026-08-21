import type { Metadata } from "next";
import { getSiteStats } from "@/lib/stats";
import { formatCents } from "@/lib/format";
import Sparkline from "@/components/Sparkline";

export const metadata: Metadata = {
  title: "Stats — outbidoutbid.lol",
  description: "Live traffic, every click, every dollar. We don't promise you visitors. We just show you the numbers.",
};

export const revalidate = 30;

function minutesLabel(min: number | null): string {
  if (min == null) return "—";
  if (min < 60) return `${Math.round(min)} min`;
  const hours = min / 60;
  if (hours < 48) return `${hours.toFixed(1)} hr`;
  return `${(hours / 24).toFixed(1)} days`;
}

export default async function StatsPage() {
  const stats = await getSiteStats();
  const dashboardUrl = process.env.NEXT_PUBLIC_VEMETRIC_PUBLIC_URL;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold tracking-tight mb-2">Everything we know, and so do you.</h1>
      <p className="text-muted mb-8">
        Live traffic, every click, every dollar. We don&apos;t promise you visitors. We just show you the numbers.
      </p>

      {dashboardUrl && (
        <p className="mb-8 text-sm">
          Traffic and sources live on the{" "}
          <a href={dashboardUrl} target="_blank" rel="noopener noreferrer" className="text-accent underline">
            public Vemetric dashboard
          </a>
          .
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
        <Stat label="Total bids" value={String(stats.totalBids)} />
        <Stat label="Total revenue" value={formatCents(stats.totalRevenueCents)} highlight />
        <Stat label="Board value" value={formatCents(stats.currentBoardValueCents)} />
        <Stat label="Listings live" value={String(stats.listingsLive)} />
        <Stat label="Avg reign" value={minutesLabel(stats.avgReignMinutes)} />
        <Stat label="Longest reign" value={minutesLabel(stats.longestReignMinutes)} />
        <Stat label="outbid.lol reclaims" value={String(stats.outbidLolReclaims)} />
      </div>

      <h2 className="text-lg font-bold mb-3">outbid.lol&apos;s #1, over time</h2>
      {stats.snapshotHistory.length >= 2 ? (
        <div className="mb-10">
          <Sparkline points={stats.snapshotHistory.map((s) => s.amountCents)} />
        </div>
      ) : (
        <p className="text-muted mb-10">Not enough history yet.</p>
      )}

      <h2 className="text-lg font-bold mb-3">Every listing, cost per click</h2>
      {stats.listingsByCpc.length === 0 ? (
        <p className="text-muted">Nobody has visited yet, including, apparently, you.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-separate [border-spacing:0_8px]">
            <thead>
              <tr className="text-left text-muted">
                <th className="pb-1 px-2 font-medium">Listing</th>
                <th className="pb-1 px-2 font-medium text-right tnum">Paid</th>
                <th className="pb-1 px-2 font-medium text-right tnum">Clicks</th>
                <th className="pb-1 px-2 font-medium text-right tnum">Cost per click</th>
              </tr>
            </thead>
            <tbody>
              {stats.listingsByCpc.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 px-2 rounded-l-xl bg-surface border border-r-0 border-border">{l.displayName}</td>
                  <td className="py-2.5 px-2 text-right tnum bg-surface border-y border-border">{formatCents(l.amountCents)}</td>
                  <td className="py-2.5 px-2 text-right tnum bg-surface border-y border-border">{l.clicks}</td>
                  <td className="py-2.5 px-2 text-right tnum font-semibold rounded-r-xl bg-surface border border-l-0 border-border">
                    {l.cpcCents != null ? formatCents(l.cpcCents) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${highlight ? "bg-accent-tint-strong border-accent/30" : "bg-surface border-border"}`}>
      <p className="text-xs text-muted uppercase tracking-wide">{label}</p>
      <p className={`tnum font-extrabold text-xl mt-1 ${highlight ? "text-accent" : ""}`}>{value}</p>
    </div>
  );
}
