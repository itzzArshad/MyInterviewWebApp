import type { Metadata, Viewport } from "next";
import { Archivo, Atkinson_Hyperlegible_Next, JetBrains_Mono, Literata } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

// Interface and headings, lesson text, and your own notes each have their own voice.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const literata = Literata({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-literata", display: "swap" });
// Drawn for easy reading: letters that are often mixed up (I, l, 1, O, 0) all look different.
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson", display: "swap", adjustFontFallback: false });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Academy", template: "%s · Academy" },
  description: "Personal Java Backend Developer Academy",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Academy", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef0ed" },
    { media: "(prefers-color-scheme: dark)", color: "#111312" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} ${literata.variable} ${atkinson.variable} ${mono.variable}`}>
      <body className="min-h-dvh">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
