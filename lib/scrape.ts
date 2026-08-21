export interface ScrapedMetadata {
  title: string | null;
  description: string | null;
  faviconUrl: string | null;
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
  /^172\.(1[6-9]|2\d|3[01])\./,
];

function isPrivateHost(hostname: string): boolean {
  return PRIVATE_HOST_PATTERNS.some((p) => p.test(hostname));
}

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(html: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return stripHtml(match[1]);
  }
  return null;
}

/**
 * Fetches og:title/og:description/favicon for a URL. Server-side only.
 * Never follows redirects into private address space. 3s timeout. Never throws —
 * a failed scrape returns nulls so checkout is never blocked on it.
 */
export async function scrapeMetadata(rawUrl: string): Promise<ScrapedMetadata> {
  const empty: ScrapedMetadata = { title: null, description: null, faviconUrl: null };

  let url: URL;
  try {
    url = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
  } catch {
    return empty;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return empty;
  if (isPrivateHost(url.hostname)) return empty;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "outbidoutbid.lol metadata fetcher" },
    });

    // Guard against redirects landing on a private host.
    if (isPrivateHost(new URL(res.url).hostname)) return empty;
    if (!res.ok) return empty;

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("html")) return empty;

    const html = await res.text();

    const title = extractMeta(html, [
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i,
      /<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:title["']/i,
      /<title[^>]*>([^<]*)<\/title>/i,
    ]);

    let description = extractMeta(html, [
      /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i,
      /<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:description["']/i,
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i,
      /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i,
    ]);
    if (description && description.length > 160) {
      description = `${description.slice(0, 157).trimEnd()}...`;
    }

    // Prefer the page's og:image (a real profile photo/avatar on platforms like
    // YouTube, Instagram, GitHub) over the generic site favicon — it's a far
    // better listing thumbnail when the site is willing to serve it to us.
    const ogImagePath = extractMeta(html, [
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i,
      /<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:image["']/i,
    ]);
    const faviconPath = extractMeta(html, [
      /<link[^>]+rel=["'](?:shortcut icon|icon|apple-touch-icon)["'][^>]+href=["']([^"']*)["']/i,
      /<link[^>]+href=["']([^"']*)["'][^>]+rel=["'](?:shortcut icon|icon|apple-touch-icon)["']/i,
    ]);
    let faviconUrl: string | null = null;
    const imagePath = ogImagePath || faviconPath;
    if (imagePath) {
      try {
        faviconUrl = new URL(imagePath, url).toString();
      } catch {
        faviconUrl = null;
      }
    }
    if (!faviconUrl) {
      faviconUrl = `${url.protocol}//${url.hostname}/favicon.ico`;
    }

    return { title, description, faviconUrl };
  } catch {
    return empty;
  } finally {
    clearTimeout(timeout);
  }
}
