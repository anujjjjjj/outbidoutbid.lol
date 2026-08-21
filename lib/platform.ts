export interface Platform {
  name: string;
  emoji: string;
}

/** Hostname substrings, longest/most-specific first where it matters. */
const PLATFORMS: [substr: string, platform: Platform][] = [
  ["linkedin.com", { name: "LinkedIn", emoji: "💼" }],
  ["youtube.com", { name: "YouTube", emoji: "▶️" }],
  ["youtu.be", { name: "YouTube", emoji: "▶️" }],
  ["instagram.com", { name: "Instagram", emoji: "📸" }],
  ["twitter.com", { name: "X", emoji: "✕" }],
  ["x.com", { name: "X", emoji: "✕" }],
  ["tiktok.com", { name: "TikTok", emoji: "🎵" }],
  ["github.com", { name: "GitHub", emoji: "🐙" }],
  ["facebook.com", { name: "Facebook", emoji: "📘" }],
  ["reddit.com", { name: "Reddit", emoji: "👽" }],
  ["discord.gg", { name: "Discord", emoji: "💬" }],
  ["discord.com", { name: "Discord", emoji: "💬" }],
  ["t.me", { name: "Telegram", emoji: "✈️" }],
  ["telegram.org", { name: "Telegram", emoji: "✈️" }],
  ["twitch.tv", { name: "Twitch", emoji: "🎮" }],
  ["substack.com", { name: "Substack", emoji: "✉️" }],
  ["medium.com", { name: "Medium", emoji: "📝" }],
  ["spotify.com", { name: "Spotify", emoji: "🎧" }],
  ["producthunt.com", { name: "Product Hunt", emoji: "🐱" }],
];

/** Best-effort platform detection from a stored URL target, for display only. */
export function detectPlatform(rawUrl: string): Platform | null {
  let hostname: string;
  try {
    hostname = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
  const hit = PLATFORMS.find(([substr]) => hostname === substr || hostname.endsWith(`.${substr}`));
  return hit ? hit[1] : null;
}
