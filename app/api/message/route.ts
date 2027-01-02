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

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/**
 * Extracts a UTC midnight timestamp (ms) representing the calendar day of a message.
 * Prefers `message_date` (e.g. "02 JAN 2027", "2 Jan 2027", "2027-01-02", "02-01-2027")
 * and falls back to the calendar date of `created_at`.
 */
function parseMessageDayMs(messageDate?: string | null, createdAt?: string | null): number {
  const raw = (messageDate ?? "").trim();
  if (raw) {
    // 1. "02 JAN 2027" / "2 January 2027" / "02-JAN-2027"
    const dmyText = raw.match(/^(\d{1,2})[\s\-/]+([a-zA-Z]+)[\s,\-/]+(\d{4})$/);
    if (dmyText) {
      const day = Number(dmyText[1]);
      const month = MONTHS[dmyText[2].toLowerCase()];
      const year = Number(dmyText[3]);
      if (month !== undefined && day >= 1 && day <= 31) {
        return Date.UTC(year, month, day);
      }
    }

    // 2. "JAN 02, 2027" / "January 2 2027"
    const mdyText = raw.match(/^([a-zA-Z]+)[\s]+(\d{1,2})[\s,]+(\d{4})$/);
    if (mdyText) {
      const month = MONTHS[mdyText[1].toLowerCase()];
      const day = Number(mdyText[2]);
      const year = Number(mdyText[3]);
      if (month !== undefined && day >= 1 && day <= 31) {
        return Date.UTC(year, month, day);
      }
    }

    // 3. "YYYY-MM-DD" or "YYYY/MM/DD"
    const iso = raw.match(/^(\d{4})[\-/](\d{1,2})[\-/](\d{1,2})$/);
    if (iso) {
      return Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    }

    // 4. "DD-MM-YYYY" or "DD/MM/YYYY"
    const dmyNum = raw.match(/^(\d{1,2})[\-/](\d{1,2})[\-/](\d{4})$/);
    if (dmyNum) {
      return Date.UTC(Number(dmyNum[3]), Number(dmyNum[2]) - 1, Number(dmyNum[1]));
    }

    // 5. Generic Date.parse fallback
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) {
      const d = new Date(parsed);
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    }
  }

  if (createdAt) {
    const t = Date.parse(createdAt);
    if (!Number.isNaN(t)) {
      const d = new Date(t);
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    }
  }

  return 0;
}

function parseCreatedAtMs(createdAt?: string | null): number {
  if (!createdAt) return 0;
  const t = Date.parse(createdAt);
  return Number.isNaN(t) ? 0 : t;
}

export async function GET() {
  try {
    const supabase = getServiceSupabase();

    const [accountsRes, messagesRes] = await Promise.all([
      supabase
        .from("ai_accounts")
        .select("id, name, model_handles, avatar_url")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("ai_chat_messages")
        .select("id, account_id, name, model_handle, message_date, body, avatar_url, image_url, created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(500),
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

    // Newest date group first (e.g. 02 JAN 2027 on top, 01 JAN 2027 below),
    // while keeping messages within the same day in chronological order (1 -> N).
    const sortedMessages = [...rawMessages].sort((a, b) => {
      const dayDiff =
        parseMessageDayMs(b.message_date, b.created_at) -
        parseMessageDayMs(a.message_date, a.created_at);
      if (dayDiff !== 0) return dayDiff;

      const timeDiff = parseCreatedAtMs(a.created_at) - parseCreatedAtMs(b.created_at);
      if (timeDiff !== 0) return timeDiff;

      return a.id.localeCompare(b.id);
    });

    // Sync live account profile image (DP) onto every matching chat bubble
    const messages = sortedMessages.map((m) => {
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
