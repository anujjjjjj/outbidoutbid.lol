import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rules — outbidoutbid.lol",
  description: "Plain language. No legalese cosplay.",
};

const rules = [
  "We take real money. Stripe handles it, we never see your card.",
  "Your amount decides your rank. Someone can outbid you while you're at checkout. That's the game.",
  "We review every listing. No porn, no crypto casinos, no malware, no politics. Rejected bids are refunded in full.",
  "We don't do refunds once you're live. You bought a spot on a joke website and we gave you one.",
  "We are not affiliated with outbid.lol. We are enormous fans of outbid.lol.",
];

export default function RulesPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold tracking-tight mb-8">Rules</h1>
      <ul className="flex flex-col gap-3">
        {rules.map((rule) => (
          <li key={rule} className="rounded-2xl border border-border bg-surface px-5 py-4 text-lg">
            {rule}
          </li>
        ))}
      </ul>
    </div>
  );
}
