import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from("admin_pinned_messages")
      .select("id, message, updated_at, created_at")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      return NextResponse.json({ message: "", updated_at: null }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    }

    const row = data[0] as { message?: string | null; updated_at?: string | null };
    return NextResponse.json(
      {
        message: typeof row.message === "string" ? row.message : "",
        updated_at: row.updated_at ?? null,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch {
    return NextResponse.json({ message: "", updated_at: null }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }
}
