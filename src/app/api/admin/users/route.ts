import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const roleSchema = z.object({ userId: z.string().uuid(), role: z.enum(["client", "employee", "admin", "owner"]) });
const deleteSchema = z.object({ userId: z.string().uuid(), confirmEmail: z.string().email() });

async function authorize() {
  const session = await createClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return { response: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  const { data: profile, error } = await session.from("profiles").select("role").eq("id", user.id).single();
  if (error || !profile || !["admin", "owner"].includes(profile.role)) return { response: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  const admin = createAdminClient();
  return { session, admin, actorId: user.id, actorRole: profile.role };
}

async function ownerCount(session: Awaited<ReturnType<typeof createClient>>) {
  const { count, error } = await session.from("profiles").select("id", { count: "exact", head: true }).eq("role", "owner");
  if (error) throw new Error("Could not verify the owner accounts.");
  return count ?? 0;
}

export async function PATCH(request: Request) {
  try {
    const auth = await authorize();
    if ("response" in auth) return auth.response;
    const parsed = roleSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Choose a valid account role." }, { status: 400 });
    if (parsed.data.userId === auth.actorId) return NextResponse.json({ error: "You cannot change your own role." }, { status: 400 });
    if (parsed.data.role === "owner" && auth.actorRole !== "owner") return NextResponse.json({ error: "Only an owner can grant owner access." }, { status: 403 });

    const { session } = auth;
    const { data: target, error: targetError } = await session.from("profiles").select("id,role").eq("id", parsed.data.userId).maybeSingle();
    if (targetError || !target) return NextResponse.json({ error: "User account not found." }, { status: 404 });
    if ((target.role === "admin" || parsed.data.role === "admin") && auth.actorRole !== "owner") return NextResponse.json({ error: "Only an owner can grant or change administrator access." }, { status: 403 });
    if (target.role === "owner" && auth.actorRole !== "owner") return NextResponse.json({ error: "Only an owner can change owner access." }, { status: 403 });
    if (target.role === "owner" && parsed.data.role !== "owner" && await ownerCount(session) <= 1) return NextResponse.json({ error: "The primary owner account cannot be removed as the last owner." }, { status: 409 });

    const { error } = await session.from("profiles").update({ role: parsed.data.role, updated_at: new Date().toISOString() }).eq("id", parsed.data.userId);
    if (error) return NextResponse.json({ error: "Could not update this account role." }, { status: 400 });
    await session.from("audit_logs").insert({ actor_id: auth.actorId, action: "user.role_changed", entity_type: "profile", entity_id: parsed.data.userId, details: { old_role: target.role, new_role: parsed.data.role } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Account management unavailable." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await authorize();
    if ("response" in auth) return auth.response;
    if (!auth.admin) return NextResponse.json({ error: "Account deletion requires SUPABASE_SERVICE_ROLE_KEY in the server environment." }, { status: 503 });
    const parsed = deleteSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter the account email to confirm deletion." }, { status: 400 });
    if (parsed.data.userId === auth.actorId) return NextResponse.json({ error: "You cannot delete your own signed-in account." }, { status: 400 });

    const { admin } = auth;
    const [{ data: targetProfile, error: profileError }, { data: targetResult, error: authError }] = await Promise.all([
      admin.from("profiles").select("id,role").eq("id", parsed.data.userId).maybeSingle(),
      admin.auth.admin.getUserById(parsed.data.userId),
    ]);
    const targetAccount = targetResult?.user;
    if (profileError || authError || !targetProfile || !targetAccount) return NextResponse.json({ error: "User account not found." }, { status: 404 });
    if ((targetProfile.role === "owner" || targetProfile.role === "admin") && auth.actorRole !== "owner") return NextResponse.json({ error: "Only an owner can delete an administrator account." }, { status: 403 });
    if (parsed.data.confirmEmail.toLocaleLowerCase() !== (targetAccount.email ?? "").toLocaleLowerCase()) return NextResponse.json({ error: "The confirmation email does not match this account." }, { status: 400 });
    if (targetProfile.role === "owner" && await ownerCount(auth.session) <= 1) return NextResponse.json({ error: "The primary owner account cannot be deleted while it is the only owner." }, { status: 409 });

    const { data: clientApps, error: appsReadError } = await admin.from("applications").select("id").eq("client_id", parsed.data.userId);
    if (appsReadError) return NextResponse.json({ error: "Could not prepare the account data for deletion." }, { status: 500 });
    const appIds = (clientApps ?? []).map(item => item.id);
    let docsQuery = admin.from("uploaded_documents").select("storage_path").eq("client_id", parsed.data.userId);
    if (appIds.length) docsQuery = admin.from("uploaded_documents").select("storage_path").or(`client_id.eq.${parsed.data.userId},application_id.in.(${appIds.join(",")})`);
    const { data: documents, error: docsReadError } = await docsQuery;
    if (docsReadError) return NextResponse.json({ error: "Could not prepare the account documents for deletion." }, { status: 500 });
    const paths = Array.from(new Set((documents ?? []).map(item => item.storage_path)));
    for (let start = 0; start < paths.length; start += 100) {
      const { error } = await admin.storage.from("client-documents").remove(paths.slice(start, start + 100));
      if (error) return NextResponse.json({ error: "Could not remove the account’s stored documents. Account records were not deleted, but some files may already have been removed; check before retrying." }, { status: 500 });
    }

    const cleanup = [
      () => admin.from("applications").update({ assigned_to: null }).eq("assigned_to", parsed.data.userId),
      () => admin.from("uploaded_documents").update({ reviewed_by: null }).eq("reviewed_by", parsed.data.userId),
      () => admin.from("tasks").update({ assigned_to: null }).eq("assigned_to", parsed.data.userId),
      () => admin.from("tasks").update({ created_by: null }).eq("created_by", parsed.data.userId),
      () => admin.from("application_status_history").update({ changed_by: null }).eq("changed_by", parsed.data.userId),
      () => admin.from("email_logs").update({ created_by: null }).eq("created_by", parsed.data.userId),
      () => admin.from("company_settings").update({ updated_by: null }).eq("updated_by", parsed.data.userId),
      () => admin.from("audit_logs").update({ actor_id: null }).eq("actor_id", parsed.data.userId),
      () => admin.from("messages").delete().eq("sender_id", parsed.data.userId),
      () => admin.from("conversations").delete().eq("client_id", parsed.data.userId),
      () => admin.from("applications").delete().eq("client_id", parsed.data.userId),
    ];
    for (const operation of cleanup) {
      const { error } = await operation();
      if (error) return NextResponse.json({ error: "Some linked records could not be prepared. The account was not deleted; review the Supabase logs before retrying." }, { status: 500 });
    }

    await admin.from("audit_logs").insert({ actor_id: auth.actorId, action: "user.account_deleted", entity_type: "profile", entity_id: parsed.data.userId, details: { email: targetAccount.email ?? "", role: targetProfile.role } });
    const { error: deleteError } = await admin.auth.admin.deleteUser(parsed.data.userId);
    if (deleteError) return NextResponse.json({ error: "Linked application data was removed, but Supabase could not finish deleting the account. Check the Supabase Auth logs." }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Account management unavailable." }, { status: 503 });
  }
}
