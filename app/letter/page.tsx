import type { Metadata } from "next";
import LetterClient from "./LetterClient";

export const metadata: Metadata = {
  title: "HAI SUPER HERO — Letter Pad",
  description: "AI Letter Pad format inside the HAI SUPER HERO Ecosystem.",
};

export default function LetterPage() {
  return <LetterClient />;
}
