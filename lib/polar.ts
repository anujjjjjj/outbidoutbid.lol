import { Polar } from "@polar-sh/sdk";

let client: Polar | null = null;

export function polar(): Polar {
  if (client) return client;
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) throw new Error("POLAR_ACCESS_TOKEN is not set");
  client = new Polar({
    accessToken,
    server: (process.env.POLAR_SERVER as "sandbox" | "production" | undefined) ?? "production",
  });
  return client;
}
