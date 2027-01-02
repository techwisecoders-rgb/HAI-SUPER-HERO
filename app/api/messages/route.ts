// POST /api/messages  — user sends a message.
// The session_id is taken from the accompany_session_id cookie (server-trusted),
// NOT from the request body, so a client cannot spoof another visitor's thread.
//
// After the user message is persisted we evaluate the database auto_reply_rules
// table plus server-side returning-visitor / completion-milestone replies and
// persist every auto reply into Supabase via `append_auto_message`. The chat UI
// reads all messages strictly from Supabase.

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE } from "@/lib/cookies";
import { getServiceSupabase } from "@/lib/supabase/server";
import { notifyNewUserMessage } from "@/lib/telegram/notify";

export const dynamic = "force-dynamic";

const Body = z.object({
  text: z.string().trim().min(1).max(2000),
});

function isUuid(s: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

function ymdUtc(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function daysBetweenUtc(a: Date, b: Date): number {
  const MS_PER_DAY = 86_400_000;
  const ad = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  const bd = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  return Math.floor((bd - ad) / MS_PER_DAY);
}

export async function POST(req: NextRequest) {
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  if (!sessionId || !isUuid(sessionId)) {
    return NextResponse.json(
      { error: "no session — accept cookies first" },
      { status: 401 },
    );
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  try {
    const supabase = getServiceSupabase();

    // Snapshot prior user messages in Supabase before appending the new message
    // so returning-visitor and completion-milestone replies are stored in DB.
    const { data: priorMsgs } = await supabase
      .from("messages")
      .select("sender_type, text, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(500);

    const priorUserMsgs = (priorMsgs ?? []).filter(
      (m: { sender_type: string }) => m.sender_type === "user",
    ) as Array<{ sender_type: string; text: string; created_at: string }>;

    const { data, error } = await supabase
      .rpc("append_user_message", { p_session_id: sessionId, p_text: parsed.data.text })
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const fireAutoReplies = async () => {
      try {
        const { data: rules } = await supabase.rpc("list_matching_auto_rules", {
          p_text: parsed.data.text,
          p_session_id: sessionId,
        });
        const list = (rules ?? []) as Array<{ id: string; reply: string; is_welcome?: boolean }>;
        const emittedTexts: string[] = [];

        for (const r of list) {
          emittedTexts.push(r.reply);
          // eslint-disable-next-line no-await-in-loop
          await supabase.rpc("append_auto_message", {
            p_session_id: sessionId,
            p_text: r.reply,
          });
        }

        const now = new Date();
        const extraReplies: string[] = [];

        if (priorUserMsgs.length > 0) {
          const lastUser = priorUserMsgs[priorUserMsgs.length - 1];
          const lastDate = new Date(lastUser.created_at);
          const daysSinceLast = daysBetweenUtc(lastDate, now);
          const alreadyGreeted = emittedTexts.some((t) =>
            t.toLowerCase().includes("good morning boss"),
          );

          if (daysSinceLast > 7) {
            extraReplies.push(
              "Boss, I am so happy You're Back! Your superHero is awaiting for you from a long time. But Great Journeys Never Really Stop. Let's Continue Where We Left Off.",
            );
          } else if (ymdUtc(lastDate) !== ymdUtc(now) && !alreadyGreeted) {
            extraReplies.push(
              "Good Morning Boss. This is our first message for today. Welcome back. A New Day, A New Beginning.. Have A Great Day, Boss! Lets start making this day more meaningful. Your superHero is ready to complete all your today works so easily",
            );
          }
        }

        const lower = parsed.data.text.toLowerCase();
        const isCompletion =
          lower.includes("first work is successfully completed") ||
          lower.includes("work is successfully completed");

        if (isCompletion) {
          const priorCompletions = priorUserMsgs.filter((m) => {
            const t = m.text.toLowerCase();
            return (
              t.includes("first work is successfully completed") ||
              t.includes("work is successfully completed")
            );
          }).length;
          if (priorCompletions + 1 === 10) {
            extraReplies.push(
              "Look How Far We've Come! Each of our conversation is so memoriable.",
            );
          }
        }

        for (const reply of extraReplies) {
          // eslint-disable-next-line no-await-in-loop
          await supabase.rpc("append_auto_message", {
            p_session_id: sessionId,
            p_text: reply,
          });
        }
      } catch {
        // Silent — auto replies are best-effort; the user message is already persisted.
      }
    };

    await Promise.allSettled([
      notifyNewUserMessage({
        sessionId,
        text: parsed.data.text,
        createdAt: (data as { created_at?: string } | null)?.created_at ?? null,
      }),
      fireAutoReplies(),
    ]);

    return NextResponse.json(
      { ok: true, message: data },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
