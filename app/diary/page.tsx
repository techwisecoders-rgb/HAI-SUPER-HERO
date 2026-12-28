import type { Metadata } from "next";
import DiaryClient from "./DiaryClient";

export const metadata: Metadata = {
  title: "HAI SUPER HERO — Diary",
  description: "AI Diary format inside the HAI SUPER HERO Ecosystem.",
};

export default function DiaryPage() {
  return <DiaryClient />;
}
