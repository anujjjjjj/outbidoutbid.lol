import { supabaseAdmin } from "@/lib/supabase/server";
import { formatCents, displayTarget } from "@/lib/format";
import EditForm from "@/components/EditForm";
import type { Listing } from "@/lib/types";

export default async function EditPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = supabaseAdmin();
  const { data: listing } = await db
    .from("listings")
    .select("*")
    .eq("edit_token", token)
    .maybeSingle<Listing>();

  if (!listing) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <h1 className="text-xl font-semibold mb-2">Not found</h1>
        <p className="text-muted">That link doesn&apos;t match a listing. Check your receipt email.</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <h1 className="text-xl font-semibold mb-1">{displayTarget(listing.kind, listing.target)}</h1>
      <p className="text-muted mb-1 tnum">
        {formatCents(listing.amount_cents)} · {listing.status}
      </p>
      <p className="text-muted mb-6 text-sm">
        {listing.status === "pending" && "Under review. Live listings usually appear within a day."}
      </p>
      <EditForm listing={listing} token={token} />
    </div>
  );
}
