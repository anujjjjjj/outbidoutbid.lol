import { Resend } from "resend";
import { formatCents, formatDuration } from "./format";

let client: Resend | null = null;

function resend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!client) client = new Resend(key);
  return client;
}

const FROM = "outbidoutbid.lol <no-reply@outbidoutbid.lol>";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://outbidoutbid.lol";

function wrap(bodyHtml: string): string {
  return `<div style="font-family:ui-monospace,Menlo,monospace;max-width:480px;margin:0 auto;padding:24px;color:#111;">${bodyHtml}</div>`;
}

async function send(to: string, subject: string, html: string) {
  const r = resend();
  if (!r) {
    console.warn(`[email] RESEND_API_KEY not set, skipping send to ${to}: ${subject}`);
    return;
  }
  await r.emails.send({ from: FROM, to, subject, html });
}

export async function sendReceiptEmail(opts: {
  to: string;
  rank: number;
  amountCents: number;
  editToken: string;
}) {
  const editUrl = `${SITE_URL}/edit/${opts.editToken}`;
  await send(
    opts.to,
    `You're #${opts.rank}. Here's your link.`,
    wrap(`
      <p>You're #${opts.rank} on outbidoutbid.lol.</p>
      <p>You paid ${formatCents(opts.amountCents)}.</p>
      <p><a href="${editUrl}">${editUrl}</a></p>
      <p>Keep that link. It's the only way to edit or re-bid this listing — there are no accounts.</p>
    `)
  );
}

export async function sendDethronedByUserEmail(opts: {
  to: string;
  editToken: string;
  newHolderTarget: string;
  newHolderAmountCents: number;
}) {
  const editUrl = `${SITE_URL}/edit/${opts.editToken}`;
  await send(
    opts.to,
    "Someone took your spot.",
    wrap(`
      <p>${opts.newHolderTarget} outbid you, paying ${formatCents(opts.newHolderAmountCents)}.</p>
      <p><a href="${editUrl}">Reclaim it</a></p>
    `)
  );
}

export async function sendDethronedByOutbidLolEmail(opts: {
  to: string;
  editToken: string;
  heroAmountCents: number;
  outbidTopCents: number;
  startedAt: string;
  endedAt: string;
}) {
  const editUrl = `${SITE_URL}/edit/${opts.editToken}`;
  const duration = formatDuration(opts.startedAt, opts.endedAt);
  await send(
    opts.to,
    "outbid.lol beat you.",
    wrap(`
      <p>Their #1 went to ${formatCents(opts.outbidTopCents)}.</p>
      <p>You held it for ${duration}.</p>
      <p>You were defeated by a website that has never heard of you.</p>
      <p><a href="${editUrl}">Reclaim it</a></p>
    `)
  );
}

export async function sendJustMissedEmail(opts: {
  to: string;
  editToken: string;
  rank: number;
  amountCents: number;
}) {
  const editUrl = `${SITE_URL}/edit/${opts.editToken}`;
  await send(
    opts.to,
    "You just missed it.",
    wrap(`
      <p>Their #1 moved while you were paying.</p>
      <p>You're on the board at #${opts.rank} for ${formatCents(opts.amountCents)}, but the hero got away.</p>
      <p><a href="${editUrl}">Manage your listing</a></p>
    `)
  );
}
