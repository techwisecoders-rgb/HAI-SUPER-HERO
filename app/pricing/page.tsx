
import type { Metadata } from "next";
import PricingClient from "./PricingClient";

export const metadata: Metadata = {
  title: "HAI SUPER HERO — Autonomous AI Agent Pricing (2026)",
  description:
    "Autonomous AI Agent pricing plans for HAI SUPER HERO — Basic, Pro, and Advanced tiers.",
};

export default function PricingPage() {
  return (
    <div className="font-sans">
      <PricingClient />
    </div>
  );
}
