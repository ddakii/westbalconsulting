import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const { data: document, error: documentError } = await supabase
      .from("uploaded_documents")
      .select("storage_path")
      .eq("id", id)
      .single();
    if (documentError || !document) return NextResponse.json({ error: "Document not found." }, { status: 404 });

    const { data, error } = await supabase.storage
      .from("client-documents")
      .createSignedUrl(document.storage_path, 60);
    if (error || !data?.signedUrl) return NextResponse.json({ error: "Preview is unavailable." }, { status: 403 });

    const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const target = data.signedUrl.startsWith("http") ? data.signedUrl : new URL(data.signedUrl, baseUrl).toString();
    return NextResponse.redirect(target);
  } catch {
    return NextResponse.json({ error: "Document preview is unavailable." }, { status: 503 });
  }
}
