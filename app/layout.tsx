import type { Metadata } from "next";
import "./globals.css";
import { ReloadToUniverse } from "../components/ReloadToUniverse";


export const metadata: Metadata = {
  title: "HAI SUPER HERO",
  description: "HAI SUPER HERO — the next generation of human + AI companionship.",
  // Static SVG icon — generated at build time from public/icon.svg.
  // Used as the favicon and as the icon shown in OS-level push
  // notifications (Notification API picks up the smallest declared icon).
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@700;800;900&family=Noto+Sans+Telugu:wght@700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
      </head>
      <body>
        <ReloadToUniverse />
        {children}
      </body>
    </html>
  );
}
