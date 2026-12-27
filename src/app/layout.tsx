import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Nav } from "@/components/nav";
import { PwaRegister } from "@/components/pwa";

export const dynamic = "force-dynamic";
// Fetching all the feeds can take a little while on a hosted server.
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Reading and Writing",
  description: "A daily reading set, notes, and a drafting space.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Reading", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF8F3" },
    { media: "(prefers-color-scheme: dark)", color: "#1D1B22" },
  ],
};

// Runs before the page paints, so there is no flash of the wrong theme.
const themeScript = `try{var t=localStorage.getItem("theme");var d=t==="dark"||((!t||t==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Nav />
        <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 lg:pb-12 lg:pl-8 lg:pt-10">{children}</main>
        <PwaRegister />
      </body>
    </html>
  );
}
