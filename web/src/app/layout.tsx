import type { Metadata } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, DM_Sans, JetBrains_Mono } from "next/font/google";
import { MotionProvider } from "@/components/motion-provider";
import { SessionProvider } from "@/components/session";
import { TopBar } from "@/components/top-bar";
import { PageState } from "@/components/ui";
import { WakingNotice } from "@/components/waking-notice";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// Runs before paint so the saved theme applies with zero flash on reload
const themeBootScript = `(function(){try{var t=localStorage.getItem("festpass-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export const metadata: Metadata = {
  title: "FestPass",
  description: "Book college fest passes and check in with a QR code",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className={`${bricolage.variable} ${dmSans.variable} ${jetbrainsMono.variable} min-h-screen antialiased`}>
        <MotionProvider>
          {/* Outside the Suspense boundary so it shows even while the first page is still loading */}
          <WakingNotice />
          {/* One boundary around everything that reads the session or the URL, so it all hydrates together */}
          <Suspense fallback={<PageState loading />}>
            <SessionProvider>
              <TopBar />
              {children}
            </SessionProvider>
          </Suspense>
        </MotionProvider>
      </body>
    </html>
  );
}
