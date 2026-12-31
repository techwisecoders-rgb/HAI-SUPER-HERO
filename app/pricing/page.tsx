import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import PricingClient from "./PricingClient";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-pricing-inter",
  display: "swap",
});


const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-pricing-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HAI SUPER HERO — Autonomous AI Agent Pricing (2026)",
  description:
    "Autonomous AI Agent pricing plans for HAI SUPER HERO — Basic, Pro, and Advanced tiers.",
};

export default function PricingPage() {
  return (
    <div className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <PricingClient />
    </div>
  );
}
