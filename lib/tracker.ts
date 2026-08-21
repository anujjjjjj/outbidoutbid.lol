export interface OutbidTopResult {
  amountCents: number;
  target: string | null;
}

const OUTBID_URL = "https://outbid.lol/";
// outbid.lol's RSC stream sometimes backslash-escapes the embedded JSON's quotes
// (\"amountCents\":123) and sometimes doesn't, depending on nesting — tolerate both.
const AMOUNT_PATTERN = /\\?"amountCents\\?":(\d+)/g;
const SOURCE_URL_PATTERN = /\\?"sourceUrl\\?":\\?"([^"\\]*)/;

/**
 * Reads outbid.lol's public homepage and extracts their #1 listing price.
 *
 * outbid.lol embeds each listing as JSON inside a React Server Components
 * stream, e.g. {"sourceUrl":"https://example.com/",...,"amountCents":102600,...}.
 * We don't try to JSON.parse the stream (it isn't valid JSON on its own) — we
 * regex-scan for every amountCents value and take the max, which is robust to
 * field reordering and doesn't assume the board is rendered in sorted order.
 *
 * Read-only, single GET request, 5s timeout, honest UA. This is the only
 * interaction this codebase ever has with outbid.lol.
 */
export async function scrapeOutbidTop(): Promise<OutbidTopResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(OUTBID_URL, {
      signal: controller.signal,
      headers: { "User-Agent": "outbidoutbid.lol tracker (+https://outbidoutbid.lol)" },
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`outbid.lol responded ${res.status}`);
    }

    const html = await res.text();

    let max = 0;
    let maxIndex = -1;
    let match: RegExpExecArray | null;
    AMOUNT_PATTERN.lastIndex = 0;
    while ((match = AMOUNT_PATTERN.exec(html)) !== null) {
      const value = parseInt(match[1], 10);
      if (Number.isFinite(value) && value > max) {
        max = value;
        maxIndex = match.index;
      }
    }

    if (max <= 0 || maxIndex === -1) {
      throw new Error("no amountCents found in outbid.lol markup — selector likely broke");
    }

    const windowStart = Math.max(0, maxIndex - 600);
    const context = html.slice(windowStart, maxIndex);
    const sourceMatch = context.match(SOURCE_URL_PATTERN);

    return { amountCents: max, target: sourceMatch?.[1] ?? null };
  } finally {
    clearTimeout(timeout);
  }
}
