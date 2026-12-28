import type { Metadata } from "next";
import UniverseClient from "./UniverseClient";

export const metadata: Metadata = {
  title: "HAI SUPER HERO — Universe",
  description: "Explore AI models and agents in the HAI SUPER HERO Universe.",
};

export default function UniversePage() {
  return <UniverseClient />;
}
