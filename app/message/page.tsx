import type { Metadata } from "next";
import MessageClient from "./MessageClient";

export const metadata: Metadata = {
  title: "HAI SUPER HERO — AI Chat",
  description: "Live AI Chat feed inside the HAI SUPER HERO Universe.",
};

export default function MessagePage() {
  return <MessageClient />;
}
