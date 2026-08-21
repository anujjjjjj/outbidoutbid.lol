"use client";

import { useEffect, useState } from "react";
import { formatCents } from "@/lib/format";
import { trackOobEvent } from "@/lib/vemetric";

interface Result {
  found: boolean;
  rank?: number;
  amountCents?: number;
  beatThreshold?: boolean;
  justMissed?: boolean;
}

export default function SuccessBanner() {
  const [visible, setVisible] = useState(false);
  const [canceled, setCanceled] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutId = params.get("checkout_id");

    if (params.get("canceled")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading window.location can only happen client-side
      setCanceled(true);
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }

    if (!params.get("success") || !checkoutId) return;
    setVisible(true);
    window.history.replaceState({}, "", window.location.pathname);

    let tries = 0;
    const poll = async () => {
      tries += 1;
      const res = await fetch(`/api/checkout-result?checkout_id=${checkoutId}`);
      const data: Result = await res.json();
      if (data.found) {
        setResult(data);
        trackOobEvent("bid_completed", { amountCents: data.amountCents });
        return;
      }
      if (tries < 8) setTimeout(poll, 1500);
    };
    poll();
  }, []);

  if (canceled) {
    return (
      <div className="border-b border-border bg-surface">
        <div className="max-w-3xl mx-auto px-4 py-3 text-sm text-muted">Checkout canceled. Nothing was charged.</div>
      </div>
    );
  }

  if (!visible) return null;

  let message = "Processing your bid…";
  let isHeroWin = false;
  if (result?.found) {
    if (result.beatThreshold) {
      message = `You have outbid outbid.lol. You spent ${formatCents(result.amountCents!)} to be above a website. This is now permanent.`;
      isHeroWin = true;
    } else if (result.justMissed) {
      message = `Their #1 moved while you were paying. You're on the board at #${result.rank}, but the hero got away.`;
    } else {
      message = `You're #${result.rank}. It cost ${formatCents(result.amountCents!)}. We appreciate you.`;
    }
  }

  return (
    <div className={`pop-in border-b ${isHeroWin ? "border-accent bg-accent text-white" : "border-border bg-accent-tint"}`}>
      <div className="max-w-3xl mx-auto px-4 py-3 text-sm font-semibold">
        {isHeroWin && "🎉 "}
        {message}
      </div>
    </div>
  );
}
