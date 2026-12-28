import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, requireAdmin } from "@/lib/admin/guard";

const MAX_FILE_SIZE = 32 * 1024 * 1024; // 32 MB (ImgBB limit)

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function uploadToImgBB(file: File, apiKey: string): Promise<{ url: string; deleteUrl?: string }> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const base64 = bytes.toString("base64");

  const form = new FormData();
  form.append("image", base64);
  if (file.name) {
    const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 64);
    if (cleanName) form.append("name", cleanName);
  }

  const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    body: form,
  });

  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    data?: { url?: string; display_url?: string; delete_url?: string };
    error?: { message?: string };
  } | null;

  if (!res.ok || !json?.success) {
    throw new Error(json?.error?.message || "ImgBB upload failed");
  }

  const url = json.data?.display_url || json.data?.url;
  if (!url) {
    throw new Error("ImgBB did not return an image URL");
  }

  return { url, deleteUrl: json.data?.delete_url };
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const imgbbKey = String(process.env.IMGBB_API_KEY ?? "").trim();
    if (!imgbbKey) {
      return NextResponse.json(
        { error: "IMGBB_API_KEY is not configured in the server environment." },
        { status: 500 },
      );
    }

    const formData = await req.formData();
    const entry = formData.get("file");
    if (!(entry instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    if (!entry.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are supported." }, { status: 400 });
    }

    if (entry.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Image must be 32 MB or smaller." }, { status: 400 });
    }

    const uploaded = await uploadToImgBB(entry, imgbbKey);
    return NextResponse.json({
      ok: true,
      url: uploaded.url,
      deleteUrl: uploaded.deleteUrl,
      provider: "imgbb",
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      { status: 500 },
    );
  }
}
