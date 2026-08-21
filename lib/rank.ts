import { supabaseAdmin } from "./supabase/server";

/**
 * Rank a bid of `amountCents` would land at among live listings, 1-indexed.
 * Ties break toward whoever bid first, so a brand-new bid of an already-present
 * amount lands just after the existing ones (worse rank), matching ORDER BY
 * amount_cents desc, created_at asc.
 */
export async function previewRank(amountCents: number, excludeListingId?: string): Promise<number> {
  const db = supabaseAdmin();
  let query = db
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "live")
    .gt("amount_cents", amountCents);

  if (excludeListingId) query = query.neq("id", excludeListingId);

  const { count } = await query;
  return (count ?? 0) + 1;
}

export async function currentTopCents(): Promise<number> {
  const db = supabaseAdmin();
  const { data } = await db
    .from("listings")
    .select("amount_cents")
    .eq("status", "live")
    .order("amount_cents", { ascending: false })
    .limit(1)
    .maybeSingle<{ amount_cents: number }>();
  return data?.amount_cents ?? 0;
}
