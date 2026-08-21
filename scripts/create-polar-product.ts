import { Polar } from "@polar-sh/sdk";

/**
 * One-time setup: creates the pay-what-you-want product every checkout attaches to.
 * Run with `npx tsx scripts/create-polar-product.ts`, then paste the printed id into
 * POLAR_PRODUCT_ID. Running this twice creates two products — don't re-run it once
 * you've saved the id.
 */
async function main() {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) {
    console.error("Set POLAR_ACCESS_TOKEN before running this script.");
    process.exit(1);
  }

  const polar = new Polar({
    accessToken,
    server: (process.env.POLAR_SERVER as "sandbox" | "production" | undefined) ?? "production",
  });

  const product = await polar.products.create({
    name: "outbidoutbid.lol listing",
    description: "A spot on the outbidoutbid.lol leaderboard. You name the price.",
    prices: [
      {
        amountType: "custom",
        priceCurrency: "usd",
        minimumAmount: 100, // $1 floor, matches FLOOR_CENTS in lib/target.ts
      },
    ],
  });

  console.log(`Created product ${product.id} on ${process.env.POLAR_SERVER ?? "production"}.`);
  console.log("Paste this into POLAR_PRODUCT_ID — do not re-run this script.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
