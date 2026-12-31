import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";

export interface AiChatAccount {
  id: string;
  name: string;
  model_handles: string[];
  avatar_url?: string | null;
}

export interface AiChatMessage {
  id: string;
  account_id?: string | null;
  name: string;
  model_handle: string;
  message_date: string;
  body: string;
  avatar_url?: string | null;
  image_url?: string | null;
  created_at?: string;
}

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getServiceSupabase();

    const [accountsRes, messagesRes] = await Promise.all([
      supabase
        .from("ai_accounts")
        .select("id, name, model_handles, avatar_url")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(50),
      supabase
        .from("ai_chat_messages")
        .select("id, account_id, name, model_handle, message_date, body, avatar_url, image_url, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

    const accounts = (!accountsRes.error && accountsRes.data
      ? accountsRes.data
      : []) as AiChatAccount[];

    const accountById = new Map(accounts.map((a) => [a.id, a]));
    const accountByName = new Map(accounts.map((a) => [(a.name ?? "").trim().toLowerCase(), a]));
    const accountByHandle = new Map<string, AiChatAccount>();
    for (const a of accounts) {
      for (const h of a.model_handles ?? []) {
        const key = (h ?? "").trim().toLowerCase();
        if (key && !accountByHandle.has(key)) accountByHandle.set(key, a);
      }
    }

    const rawMessages = (!messagesRes.error && messagesRes.data
      ? messagesRes.data
      : []) as AiChatMessage[];

    // Sync live account profile image (DP) onto every matching chat bubble
    const messages = rawMessages.map((m) => {
      const acct =
        (m.account_id ? accountById.get(m.account_id) : undefined) ??
        accountByName.get((m.name ?? "").trim().toLowerCase()) ??
        accountByHandle.get((m.model_handle ?? "").trim().toLowerCase());
      return {
        ...m,
        avatar_url: acct?.avatar_url || m.avatar_url || null,
      };
    });

    return NextResponse.json({ accounts, messages }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ accounts: [], messages: [] }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }
}
