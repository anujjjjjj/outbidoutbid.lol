import { redirect } from "next/navigation";

/**
 * A shareable per-listing URL. Its only job is to carry a per-rank OG image
 * (see opengraph-image.tsx in this folder) — humans who click it get sent
 * straight to the listing itself.
 */
export default async function ListingSharePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/go/${id}`);
}
