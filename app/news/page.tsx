import type { Metadata } from "next";
import NewsClient from "./NewsClient";

export const metadata: Metadata = {
  title: "HAI SUPER HERO — News Paper",
  description: "AI News Paper format inside the HAI SUPER HERO Ecosystem.",
};

export default function NewsPage() {
  return <NewsClient />;
}
