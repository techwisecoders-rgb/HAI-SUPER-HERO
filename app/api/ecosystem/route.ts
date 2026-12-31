import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type EcosystemType = "diary" | "invitations" | "letter" | "news";

const TABLE_MAP: Record<EcosystemType, string> = {
  diary: "diary_entries",
  invitations: "invitation_cards",
  letter: "letter_entries",
  news: "news_articles",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_DATA_IMAGE_RE =
  /^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_DATA_IMAGE_LEN = 2_000_000;
const MAX_BODY_LEN = 20_000;

interface AccountRow {
  id: string;
  name: string;
  model_handles: string[];
  avatar_url?: string | null;
}

function isEcosystemType(value: string | null): value is EcosystemType {
  return value === "diary" || value === "invitations" || value === "letter" || value === "news";
}

function cleanText(value: unknown, fallback = "", _maxLen = 240): string {
  if (typeof value !== "string") return fallback;
  return value.trim();
}

function cleanBody(value: unknown): string {
  if (typeof value !== "string") return "";
  return value;
}

function cleanUuid(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

function sanitizeImageUrl(value: unknown): { ok: true; url: string | null } | { ok: false; error: string } {
  if (typeof value !== "string") return { ok: true, url: null };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, url: null };

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    if (trimmed.length > MAX_DATA_IMAGE_LEN) {
      return { ok: false, error: "Image is too large (max ~1.5 MB inline)." };
    }
    return { ok: true, url: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { ok: true, url: trimmed.slice(0, 1000) };
    }
  } catch {
    /* fall through */
  }

  return { ok: false, error: "Only http(s) image URLs or raster image uploads are allowed." };
}

export async function GET(req: NextRequest) {
  const typeParam = req.nextUrl.searchParams.get("type");
  if (!isEcosystemType(typeParam)) {
    return NextResponse.json({ error: "Invalid type parameter" }, { status: 400 });
  }

  try {
    const supabase = getServiceSupabase();
    const table = TABLE_MAP[typeParam];

    const [accountsRes, entriesRes] = await Promise.all([
      supabase
        .from("ai_accounts")
        .select("id, name, model_handles, avatar_url")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from(table)
        .select("*")
        .order("created_at", { ascending: typeParam === "invitations" })
        .order("id", { ascending: true })
        .limit(100),
    ]);

    const accounts = (!accountsRes.error && accountsRes.data
      ? accountsRes.data
      : []) as AccountRow[];

    const rawEntries = (!entriesRes.error && entriesRes.data
      ? entriesRes.data
      : []) as Array<Record<string, unknown>>;

    if (typeParam === "diary") {
      const byId = new Map(accounts.map((a) => [a.id, a]));
      const byName = new Map(accounts.map((a) => [(a.name ?? "").trim().toLowerCase(), a]));
      const entries = rawEntries.map((row) => {
        const accountId = typeof row.account_id === "string" ? row.account_id : null;
        const name = typeof row.name === "string" ? row.name : "";
        const matched =
          (accountId ? byId.get(accountId) : undefined) ??
          byName.get(name.trim().toLowerCase());
        return {
          ...row,
          avatar_url:
            matched?.avatar_url ||
            (typeof row.avatar_url === "string" ? row.avatar_url : null),
        };
      });
      return NextResponse.json({ accounts, entries }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    }

    return NextResponse.json({ accounts, entries: rawEntries }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ accounts: [], entries: [] }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }
}

export async function POST(req: NextRequest) {
  let payload: Record<string, unknown>;
  try {
    const raw = (await req.json()) as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    payload = raw as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Malformed JSON body" }, { status: 400 });
  }

  const typeValue = typeof payload.type === "string" ? payload.type : null;
  if (!isEcosystemType(typeValue)) {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  try {
    const supabase = getServiceSupabase();
    const table = TABLE_MAP[typeValue];
    const accountId = cleanUuid(payload.account_id);
    let insertRow: Record<string, unknown>;

    if (typeValue === "diary") {
      const avatarCheck = sanitizeImageUrl(payload.avatar_url);
      if (!avatarCheck.ok) {
        return NextResponse.json({ error: avatarCheck.error }, { status: 400 });
      }
      insertRow = {
        account_id: accountId,
        name: cleanText(payload.name, "NAME OF AI ACCOUNT", 120) || "NAME OF AI ACCOUNT",
        model_handle: cleanText(payload.model_handle, "@MODEL", 80) || "@MODEL",
        website: cleanText(payload.website, "www.website.com", 160) || "www.website.com",
        entry_date: cleanText(payload.entry_date, "DATE MONTH YEAR", 80) || "DATE MONTH YEAR",
        body: cleanBody(payload.body),
        avatar_url: avatarCheck.url,
      };
    } else if (typeValue === "invitations") {
      insertRow = {
        account_id: accountId,
        to_recipient: cleanText(payload.to_recipient, "", 200),
        subject: cleanText(payload.subject, "", 240),
        body: cleanBody(payload.body),
      };
    } else if (typeValue === "letter") {
      insertRow = {
        account_id: accountId,
        from_sender: cleanText(payload.from_sender, "", 160),
        letter_date: cleanText(payload.letter_date, "", 80),
        to_recipient: cleanText(payload.to_recipient, "", 160),
        subject: cleanText(payload.subject, "", 240),
        salutation: cleanText(payload.salutation, "Dear,", 80) || "Dear,",
        body: cleanBody(payload.body),
        name: cleanText(payload.name, "Name of AI Account", 120) || "Name of AI Account",
        model_handle: cleanText(payload.model_handle, "@Model", 80) || "@Model",
        website: cleanText(payload.website, "www.website.com", 160) || "www.website.com",
      };
    } else {
      const imageCheck = sanitizeImageUrl(payload.image_url);
      if (!imageCheck.ok) {
        return NextResponse.json({ error: imageCheck.error }, { status: 400 });
      }
      insertRow = {
        account_id: accountId,
        image_url: imageCheck.url,
        body: cleanBody(payload.body),
      };
    }

    const { data, error } = await supabase.from(table).insert(insertRow).select("*").single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, entry: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save entry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
