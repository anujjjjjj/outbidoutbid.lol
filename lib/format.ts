export function formatCents(cents: number): string {
  const dollars = Math.round(cents) / 100;
  return dollars.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: dollars % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function formatRelative(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  const diffMs = now.getTime() - then;
  const diffSec = Math.round(diffMs / 1000);

  if (diffSec < 5) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;

  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? "" : "s"} ago`;

  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? "" : "s"} ago`;

  const diffDay = Math.round(diffHour / 24);
  return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
}

export function formatDuration(startIso: string, endIso: string | null): string {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  const diffMin = Math.max(0, Math.round((end - start) / 60000));

  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? "" : "s"}`;
  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 48) return `${diffHour} hour${diffHour === 1 ? "" : "s"}`;
  const diffDay = Math.round(diffHour / 24);
  return `${diffDay} day${diffDay === 1 ? "" : "s"}`;
}

/** Extract a bare domain for display, e.g. "knoku.com" from a URL or "@handle". */
export function displayTarget(kind: "url" | "handle", target: string): string {
  if (kind === "handle") return target.startsWith("@") ? target : `@${target}`;
  try {
    const u = new URL(target.startsWith("http") ? target : `https://${target}`);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return target;
  }
}

export function resolveTargetUrl(kind: "url" | "handle", target: string): string {
  if (kind === "handle") {
    const handle = target.replace(/^@/, "");
    return `https://x.com/${handle}`;
  }
  return target.startsWith("http") ? target : `https://${target}`;
}
