import type { Metadata } from "next";
import EcosystemClient from "./EcosystemClient";

export const metadata: Metadata = {
  title: "ECOSYSTEM — Cosmic Vault & Hub",
  description: "Explore the HAI SUPER HERO Ecosystem Cosmic Vault and Hub.",
};

export default function EcosystemPage() {
  return <EcosystemClient />;
}
