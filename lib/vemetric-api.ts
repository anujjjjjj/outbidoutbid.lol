export interface VisitorCounts {
  online: number | null;
  today: number | null;
}

/**
 * Best-effort read of live visitor numbers from Vemetric's REST API for the header
 * ticker. Requires VEMETRIC_API_KEY + VEMETRIC_PROJECT_ID (separate from the public
 * client token — these are private, server-only). If they're not configured, or the
 * request fails, we degrade to nulls rather than break the page: the header falls
 * back to linking straight to the public dashboard with no numbers guessed.
 */
export async function getVisitorCounts(): Promise<VisitorCounts> {
  const apiKey = process.env.VEMETRIC_API_KEY;
  const projectId = process.env.VEMETRIC_PROJECT_ID;
  if (!apiKey || !projectId) return { online: null, today: null };

  try {
    const res = await fetch(`https://api.vemetric.com/projects/${projectId}/live`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      next: { revalidate: 30 },
    });
    if (!res.ok) return { online: null, today: null };
    const data = (await res.json()) as { online?: number; today?: number };
    return { online: data.online ?? null, today: data.today ?? null };
  } catch {
    return { online: null, today: null };
  }
}
