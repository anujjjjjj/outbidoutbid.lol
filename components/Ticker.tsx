"use client";

import { formatCents } from "@/lib/format";

export interface TickerItem {
  id: string;
  kind: "bid" | "tracker";
  label: string;
  amountCents: number;
}

export default function Ticker({ items }: { items: TickerItem[] }) {
  if (items.length === 0) return null;

  return (
    <div className="overflow-hidden bg-background">
      <div className="max-w-2xl mx-auto px-4 pb-6 flex items-center justify-center gap-2 overflow-x-auto text-xs whitespace-nowrap">
        {items.map((item) => (
          <span
            key={item.id}
            className={
              item.kind === "tracker"
                ? "pop-in inline-flex items-center gap-1 rounded-full bg-accent-tint text-accent-dark font-semibold tnum px-2.5 py-1"
                : "inline-flex items-center gap-1 rounded-full bg-background text-muted tnum px-2.5 py-1 border border-border"
            }
          >
            {item.label} → {formatCents(item.amountCents)}
          </span>
        ))}
      </div>
    </div>
  );
}
