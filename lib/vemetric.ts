"use client";

import { vemetric } from "@vemetric/web";

let initialized = false;

export function initVemetric() {
  if (initialized) return;
  const token = process.env.NEXT_PUBLIC_VEMETRIC_TOKEN;
  if (!token) return;
  vemetric.init({ token, trackPageViews: true, trackOutboundLinks: true });
  initialized = true;
}

export type OobEventName =
  | "bid_started"
  | "bid_completed"
  | "hero_claimed"
  | "hero_lost_to_outbidlol"
  | "listing_clicked";

export function trackOobEvent(name: OobEventName, eventData?: Record<string, unknown>) {
  if (!initialized) return;
  void vemetric.trackEvent(name, { eventData });
}
