import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ note: z.string().trim().min(2).max(2000) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["admin", "owner", "employee"].includes(profile.role)) return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a note of up to 2,000 characters." }, { status: 400 });
  const { data: app } = await supabase.from("applications").select("id,status").eq("id", id).maybeSingle();
  if (!app) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  const { data: note, error } = await supabase.from("application_status_history").insert({ application_id: id, changed_by: user.id, old_status: app.status, new_status: app.status, note: parsed.data.note }).select("id,note,created_at").single();
  if (error) return NextResponse.json({ error: "Could not save note." }, { status: 400 });
  return NextResponse.json({ ok: true, note });
}
