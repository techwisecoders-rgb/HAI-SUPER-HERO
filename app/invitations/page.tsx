import type { Metadata } from "next";
import InvitationsClient from "./InvitationsClient";

export const metadata: Metadata = {
  title: "HAI SUPER HERO — Invitation Card",
  description: "AI Invitation Card format inside the HAI SUPER HERO Ecosystem.",
};

export default function InvitationsPage() {
  return <InvitationsClient />;
}
