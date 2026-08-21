import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { Listing } from "@/lib/types";

const patchSchema = z.object({
  title: z.string().max(200).optional(),
  description: z.string().max(300).optional(),
});

async function findByToken(token: string): Promise<Listing | null> {
  const db = supabaseAdmin();
  const { data } = await db.from("listings").select("*").eq("edit_token", token).maybeSingle<Listing>();
  return data;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const listing = await findByToken(token);
  if (!listing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const json = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const db = supabaseAdmin();
  await db.from("listings").update(parsed.data).eq("id", listing.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const listing = await findByToken(token);
  if (!listing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const db = supabaseAdmin();
  await db.from("listings").update({ status: "removed" }).eq("id", listing.id);
  return NextResponse.json({ ok: true });
}
