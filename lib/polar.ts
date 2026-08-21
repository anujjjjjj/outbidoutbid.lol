import { Polar } from "@polar-sh/sdk";

let client: Polar | null = null;

export function polar(): Polar {
  if (client) return client;
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) throw new Error("POLAR_ACCESS_TOKEN is not set");
  client = new Polar({
    accessToken,
    // "??" only falls back on null/undefined — an env var set to an empty string
    // (e.g. from a blank .env import) would slip through as server: "", which the
    // SDK can't resolve to a URL at all. "||" also catches that case.
    server: (process.env.POLAR_SERVER as "sandbox" | "production" | undefined) || "production",
  });
  return client;
}
