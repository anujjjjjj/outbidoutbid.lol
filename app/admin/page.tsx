import { supabaseAdmin } from "@/lib/supabase/server";
import AdminPanel from "@/components/AdminPanel";
import { getCurrentThreshold } from "@/lib/threshold";
import type { Config, Listing } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const db = supabaseAdmin();
  const [{ data: pending }, { data: config }, threshold] = await Promise.all([
    db.from("listings").select("*").eq("status", "pending").order("created_at", { ascending: true }),
    db.from("config").select("*").eq("id", 1).maybeSingle<Config>(),
    getCurrentThreshold(),
  ]);

  if (!config) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-extrabold tracking-tight mb-4">Admin</h1>
        <p className="text-muted">
          Couldn&apos;t reach the database to load config. Check SUPABASE_URL / SUPABASE_SERVICE_KEY and reload.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold tracking-tight mb-8">Admin</h1>
      <AdminPanel pending={(pending as Listing[]) ?? []} config={config} thresholdCents={threshold.cents} />
    </div>
  );
}
