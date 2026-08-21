"use client";

import { useState } from "react";
import type { Listing } from "@/lib/types";

export default function EditForm({ listing, token }: { listing: Listing; token: string }) {
  const [title, setTitle] = useState(listing.title ?? "");
  const [description, setDescription] = useState(listing.description ?? "");
  const [status, setStatus] = useState<string | null>(null);
  const [removed, setRemoved] = useState(listing.status === "removed");

  async function save() {
    setStatus("Saving…");
    const res = await fetch(`/api/listings/${token}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description }),
    });
    setStatus(res.ok ? "Saved." : "Couldn't save. Try again.");
  }

  async function remove() {
    if (!confirm("Take this listing off the board? This can't be undone from here.")) return;
    const res = await fetch(`/api/listings/${token}`, { method: "DELETE" });
    if (res.ok) setRemoved(true);
  }

  if (removed) {
    return <p className="text-muted">This listing has been taken off the board.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor="title" className="block text-sm font-semibold mb-1.5">
          Title
        </label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border-2 border-border-strong bg-surface px-3 py-2 outline-none focus:border-accent"
        />
      </div>
      <div>
        <label htmlFor="description" className="block text-sm font-semibold mb-1.5">
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value.slice(0, 160))}
          rows={3}
          className="w-full rounded-xl border-2 border-border-strong bg-surface px-3 py-2 outline-none focus:border-accent"
        />
        <p className="text-xs text-muted mt-1">{description.length}/160</p>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={save} className="rounded-full bg-accent text-white px-5 py-2 text-sm font-semibold hover:bg-accent-dark transition-colors">
          Save
        </button>
        <a href={`/?prefillRaw=${encodeURIComponent(listing.kind === "handle" ? `@${listing.target}` : listing.target)}`} className="text-sm text-accent underline">
          Re-bid this listing
        </a>
        {status && <span className="text-sm text-muted">{status}</span>}
      </div>
      <div className="mt-6 pt-6 border-t border-border">
        <button onClick={remove} className="text-sm underline text-muted hover:text-danger">
          Take this listing off the board
        </button>
      </div>
    </div>
  );
}
