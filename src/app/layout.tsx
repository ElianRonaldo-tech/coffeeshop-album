import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { TabBar } from "@/components/TabBar";
import { APP_NAME } from "@/config/brand";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["500", "700"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Note le plat exact que tu as aimé, collectionne-le et recommande-le à tes amis.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#fbf3e6", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${bricolage.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Providers>
          <main className="mx-auto min-h-dvh max-w-xl pb-28">{children}</main>
          <TabBar />
        </Providers>
      </body>
    </html>
  );
}
