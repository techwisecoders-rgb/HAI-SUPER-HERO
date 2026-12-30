// Root route: redirect straight to /universe as the landing and main page.
// Using next/navigation's redirect() in a server component issues a
// server-side 307 redirect, so visiting or reloading "/" always opens /universe.
import { redirect } from "next/navigation";

export default function HomePage() {
  redirect("/universe");
}
