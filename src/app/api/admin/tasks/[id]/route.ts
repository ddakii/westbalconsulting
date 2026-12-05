import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ completed: z.boolean() });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["admin", "owner", "employee"].includes(profile.role)) return NextResponse.json({ error: "Staff access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid task update." }, { status: 400 });
  const { error } = await supabase.from("tasks").update({ completed_at: parsed.data.completed ? new Date().toISOString() : null }).eq("id", id);
  if (error) return NextResponse.json({ error: "Could not update task." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
