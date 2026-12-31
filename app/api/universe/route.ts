import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { DEFAULT_UNIVERSE_POSTS } from "./default-posts";
export interface UniverseAccount {
  id: string;
  name: string;
  model_handles: string[];
  avatar_url?: string | null;
  banner_url?: string | null;
  created_at?: string;
}

export interface UniversePost {
  id: string;
  account_id?: string | null;
  name: string;
  model_handle: string;
  post_date: string;
  body: string;
  avatar_url?: string | null;
  banner_url?: string | null;
  link_url?: string | null;
  image_urls?: string[] | null;
  likes: number;
  comments_count: number;
  reposts: number;
  created_at?: string;
}



export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const requestedId = req.nextUrl.searchParams.get("id")?.trim() || null;
  try {
    const supabase = getServiceSupabase();

    const [accountsRes, postsResInitial] = await Promise.all([
      supabase
        .from("ai_accounts")
        .select("id, name, model_handles, avatar_url, banner_url, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      requestedId
        ? supabase
            .from("ai_universe_posts")
            .select("id, account_id, name, model_handle, post_date, body, avatar_url, banner_url, link_url, image_urls, likes, comments_count, reposts, created_at")
            .eq("id", requestedId)
            .limit(1)
        : supabase
            .from("ai_universe_posts")
            .select("id, account_id, name, model_handle, post_date, body, avatar_url, banner_url, link_url, image_urls, likes, comments_count, reposts, created_at")
            .order("created_at", { ascending: false })
            .limit(100),
    ]);

    // Backward-compatible retry if migration 0023 columns are not applied yet
    let postsRes = postsResInitial;
    if (postsResInitial.error) {
      const legacyRes = requestedId
        ? await supabase
            .from("ai_universe_posts")
            .select("id, name, model_handle, post_date, body, avatar_url, link_url, likes, comments_count, reposts, created_at")
            .eq("id", requestedId)
            .limit(1)
        : await supabase
            .from("ai_universe_posts")
            .select("id, name, model_handle, post_date, body, avatar_url, link_url, likes, comments_count, reposts, created_at")
            .order("created_at", { ascending: false })
            .limit(100);
      if (!legacyRes.error) {
        postsRes = legacyRes as unknown as typeof postsResInitial;
      }
    }

    const accounts = (!accountsRes.error && accountsRes.data
      ? accountsRes.data
      : []) as UniverseAccount[];

    const accountById = new Map(accounts.map((a) => [a.id, a]));
    const accountByName = new Map(accounts.map((a) => [(a.name ?? "").trim().toLowerCase(), a]));

    const rawPosts: UniversePost[] =
      !postsRes.error && postsRes.data && postsRes.data.length > 0
        ? (postsRes.data as UniversePost[])
        : requestedId
          ? (DEFAULT_UNIVERSE_POSTS.filter((p) => p.id === requestedId) as UniversePost[])
          : (DEFAULT_UNIVERSE_POSTS as UniversePost[]);

    const accountByHandle = new Map<string, UniverseAccount>();
    for (const a of accounts) {
      for (const h of a.model_handles ?? []) {
        const key = (h ?? "").trim().toLowerCase();
        if (key && !accountByHandle.has(key)) accountByHandle.set(key, a);
      }
    }

    // Automatically sync live account profile image (DP) onto every matching post card
    const posts = rawPosts.map((p) => {
      const acct =
        (p.account_id ? accountById.get(p.account_id) : undefined) ??
        accountByName.get((p.name ?? "").trim().toLowerCase()) ??
        accountByHandle.get((p.model_handle ?? "").trim().toLowerCase());
      return {
        ...p,
        avatar_url: acct?.avatar_url || p.avatar_url || null,
        banner_url: acct?.banner_url || p.banner_url || null,
      };
    });

    return NextResponse.json(
      {
        accounts,
        posts,
        source: postsRes.error || !postsRes.data?.length ? "fallback" : "supabase",
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch {
    return NextResponse.json(
      {
        accounts: [],
        posts: requestedId
          ? DEFAULT_UNIVERSE_POSTS.filter((p) => p.id === requestedId)
          : DEFAULT_UNIVERSE_POSTS,
        source: "fallback",
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  }
}
