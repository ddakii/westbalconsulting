import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ title: z.string().trim().min(2).max(120), details: z.string().trim().max(500).optional(), dueAt: z.iso.date().optional() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: applicationId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["admin", "owner", "employee"].includes(profile.role)) return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the task details and try again." }, { status: 400 });
  const { data: app } = await supabase.from("applications").select("id").eq("id", applicationId).maybeSingle();
  if (!app) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  const { data: task, error } = await supabase.from("tasks").insert({ application_id: applicationId, created_by: user.id, title: parsed.data.title, details: parsed.data.details || null, due_at: parsed.data.dueAt ? `${parsed.data.dueAt}T23:59:00.000Z` : null }).select("id,title,details,due_at,completed_at,created_at").single();
  if (error) return NextResponse.json({ error: "Could not save task." }, { status: 400 });
  return NextResponse.json({ ok: true, task });
}
