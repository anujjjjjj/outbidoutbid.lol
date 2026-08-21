import { supabaseAdmin } from "./supabase/server";
import type { Listing } from "./types";

export const PAGE_SIZE = 50;

export async function getLivePage(page: number): Promise<{ listings: Listing[]; total: number }> {
  const db = supabaseAdmin();
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data, count } = await db
    .from("listings")
    .select("*", { count: "exact" })
    .eq("status", "live")
    .order("amount_cents", { ascending: false })
    .order("created_at", { ascending: true })
    .range(from, to);

  return { listings: (data as Listing[]) ?? [], total: count ?? 0 };
}
