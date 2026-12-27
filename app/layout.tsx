// Claude Touch This: arcade theme fonts, background layers, navbar and footer
import type { Metadata } from "next";
import { Courier_Prime, JetBrains_Mono, Press_Start_2P } from "next/font/google";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Nav, NavBar } from "@/components/Nav";
import "./globals.css";

// adjustFontFallback is off so the fallback order in globals.css is respected
const pressStart = Press_Start_2P({
  variable: "--font-press-start",
  weight: "400",
  subsets: ["latin"],
  adjustFontFallback: false,
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  adjustFontFallback: false,
});

// Only a fallback font, so it is not preloaded
const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  weight: ["400", "700"],
  subsets: ["latin"],
  adjustFontFallback: false,
  preload: false,
});

export const metadata: Metadata = {
  title: "Arcade Vault · Portal Retro",
  description: "Portal de juegos arcade retro",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${pressStart.variable} ${jetBrainsMono.variable} ${courierPrime.variable}`}
    >
      <body>
        <div className="av-bg" />
        <div className="av-noise" />
        <div id="root">
          <Suspense fallback={<NavBar />}>
            <Nav />
          </Suspense>
          <main className="av-main">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
