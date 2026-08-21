export interface ParsedTarget {
  kind: "url" | "handle";
  target: string;
}

const FLOOR_CENTS = 100;

export function normalizeAmountCents(dollarsInput: number): number {
  return Math.round(dollarsInput * 100);
}

export function belowFloor(cents: number): boolean {
  return cents < FLOOR_CENTS;
}

export { FLOOR_CENTS };

/** Parses raw form input into a stored target. Handles are stored bare (no @, no domain). */
export function parseTarget(raw: string): ParsedTarget | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("@")) {
    const handle = trimmed.slice(1).replace(/[^a-zA-Z0-9_]/g, "");
    if (!handle) return null;
    return { kind: "handle", target: handle.toLowerCase() };
  }

  // Bare handle without @ — only treat as a handle if it has no dots/slashes (not a domain).
  if (!trimmed.includes(".") && !trimmed.includes("/") && !trimmed.includes(" ")) {
    const handle = trimmed.replace(/[^a-zA-Z0-9_]/g, "");
    if (handle) return { kind: "handle", target: handle.toLowerCase() };
  }

  try {
    const withProtocol = trimmed.match(/^https?:\/\//i) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    if (!url.hostname.includes(".")) return null;
    return { kind: "url", target: url.toString() };
  } catch {
    return null;
  }
}
