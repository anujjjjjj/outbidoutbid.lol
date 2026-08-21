import HomeClient from "@/components/HomeClient";
import { computeHeroState } from "@/lib/hero";
import { getHourDeltaCents } from "@/lib/threshold";
import { getLivePage, PAGE_SIZE } from "@/lib/board";
import { getVisitorCounts } from "@/lib/vemetric-api";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; prefillRaw?: string; prefillAmount?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const [{ state, threshold }, hourDeltaCents, { listings, total }, counts] = await Promise.all([
    computeHeroState(),
    getHourDeltaCents(),
    getLivePage(page),
    getVisitorCounts(),
  ]);

  return (
    <HomeClient
      initialHero={state}
      initialThreshold={threshold}
      initialHourDeltaCents={hourDeltaCents}
      initialListings={listings}
      initialTotal={total}
      page={page}
      pageSize={PAGE_SIZE}
      live={page === 1}
      initialPrefillRaw={params.prefillRaw}
      initialPrefillAmountDollars={params.prefillAmount ? Number(params.prefillAmount) : undefined}
      counts={counts}
    />
  );
}
