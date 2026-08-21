"use client";

import { useEffect, useRef, useState } from "react";
import { trackOobEvent } from "@/lib/vemetric";

export interface BidPrefill {
  raw: string;
  amountDollars: number;
  nonce: number;
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  );
}

export default function BidForm({ prefill, defaultAmountDollars }: { prefill: BidPrefill | null; defaultAmountDollars: number }) {
  const [raw, setRaw] = useState("");
  const [amountDollars, setAmountDollars] = useState<number>(defaultAmountDollars);
  const [rank, setRank] = useState<number | null>(null);
  const [rawError, setRawError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isHandle = raw.trim().startsWith("@");

  useEffect(() => {
    if (!prefill) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting the form on an external "claim this row" signal
    setRaw(prefill.raw);
    setAmountDollars(prefill.amountDollars);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill?.nonce]);

  useEffect(() => {
    if (!amountDollars || amountDollars <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clearing a stale preview, not deriving from a prop
      setRank(null);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/rank-preview?amountDollars=${amountDollars}`);
        if (!res.ok) return;
        const data = await res.json();
        setRank(data.rank);
      } catch {
        // silent — the preview is a nicety, not load-bearing
      }
    }, 150);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [amountDollars]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setRawError(null);
    setAmountError(null);
    setGeneralError(null);

    let hasError = false;
    if (!raw.trim()) {
      setRawError("Enter a URL or @handle.");
      hasError = true;
    }
    if (!amountDollars || amountDollars < 1) {
      setAmountError("Minimum is $1.");
      hasError = true;
    }
    if (hasError) return;

    setLoading(true);
    trackOobEvent("bid_started", { amountDollars });

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw, amountDollars }),
      });
      const data = await res.json();
      if (!res.ok) {
        const message: string = data.error ?? "Something went wrong. Try again.";
        if (/url|handle/i.test(message)) setRawError(message);
        else if (/\$1|minimum/i.test(message)) setAmountError(message);
        else setGeneralError(message);
        setLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setGeneralError("Couldn't reach checkout. Try again.");
      setLoading(false);
    }
  }

  return (
    <div ref={formRef} id="bid-form" className="bg-background">
      <div className="max-w-2xl mx-auto px-4 pb-10 text-center">
        <form onSubmit={submit} className="flex flex-col items-center gap-3">
          <p className="text-sm font-semibold text-muted">
            Website, LinkedIn, YouTube, Insta, a Craigslist ad — anything with a link. Put it up and outbid others,
            especially <span className="text-accent">outbid.lol</span>. 😤
          </p>
          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-start">
            <div className="flex-1 text-left">
              <div className="relative">
                {isHandle && (
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-foreground">
                    <XIcon className="w-4 h-4" />
                  </span>
                )}
                <input
                  id="raw"
                  type="text"
                  value={raw}
                  onChange={(e) => {
                    setRaw(e.target.value);
                    if (rawError) setRawError(null);
                  }}
                  placeholder="Any link — or @handle"
                  aria-label="Any link, or @handle"
                  className={`w-full rounded-full border bg-surface py-3 text-base outline-none focus-visible:outline-none transition-colors focus:border-accent ${isHandle ? "pl-11 pr-4" : "px-5"} ${rawError ? "border-danger" : "border-border-strong"}`}
                  autoComplete="off"
                  aria-invalid={rawError ? true : undefined}
                />
              </div>
              {isHandle ? (
                <p className="mt-1.5 text-sm text-muted">Links to x.com/{raw.trim().slice(1) || "…"}</p>
              ) : (
                rawError && (
                  <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
                    {rawError}
                  </p>
                )
              )}
            </div>

            <div className={`flex items-center justify-center rounded-full border bg-surface transition-colors focus-within:border-accent ${amountError ? "border-danger" : "border-border-strong"}`}>
              <span className="pl-4 tnum font-semibold text-muted">$</span>
              <input
                id="amount"
                type="number"
                min={1}
                step={1}
                value={amountDollars}
                onChange={(e) => {
                  setAmountDollars(Number(e.target.value));
                  if (amountError) setAmountError(null);
                }}
                aria-label="Amount"
                className="w-24 bg-transparent px-2 py-3 tnum font-semibold text-base outline-none focus-visible:outline-none"
                aria-invalid={amountError ? true : undefined}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-accent text-white px-7 py-3 text-sm font-semibold shadow-sm hover:bg-accent-dark active:translate-y-px transition-all disabled:opacity-50 whitespace-nowrap"
            >
              {loading ? "Redirecting…" : "Outbid"}
            </button>
          </div>

          {amountError ? (
            <p role="alert" className="text-sm font-medium text-danger">
              {amountError}
            </p>
          ) : (
            <p className="text-sm text-muted tnum">
              {rank != null ? (
                <>
                  Your amount decides your rank. ${amountDollars} puts you at{" "}
                  <span className="font-semibold text-accent">#{rank}</span>.
                </>
              ) : (
                "Your amount decides your rank. Bid less than #1 and you'll land wherever that money takes you."
              )}
            </p>
          )}

          {generalError && (
            <p role="alert" className="text-sm font-medium text-danger rounded-2xl border border-danger/30 bg-danger/5 px-4 py-3">
              {generalError}
            </p>
          )}

          <p className="text-sm text-muted">Already on the board? Same URL, bigger number.</p>
        </form>
      </div>
    </div>
  );
}
