import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: "MindPulse — Turn YouTube Podcasts into Active Knowledge",
  description: "Transform long-form podcasts into actionable brain-training dashboards with executive hooks, mental models, active-recall quizzes, 3D flip flashcards, and 5-minute action challenges.",
  keywords: ["learning", "podcasts", "active recall", "spaced repetition", "mental models", "gemini", "ai"],
  authors: [{ name: "Rishi Sakhija" }],
  creator: "Rishi Sakhija",
  publisher: "MindPulse",
  robots: "index, follow",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://mindpulse.app",
    title: "MindPulse — Turn YouTube Podcasts into Active Knowledge",
    description: "Transform long-form podcasts into actionable brain-training dashboards with executive hooks, mental models, active-recall quizzes, 3D flip flashcards, and 5-minute action challenges.",
    siteName: "MindPulse",
  },
  twitter: {
    card: "summary_large_image",
    title: "MindPulse",
    description: "Turn YouTube podcasts into brain-training dashboards with AI-powered active recall.",
  },
  verification: {
    google: "google-site-verification-code",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-background text-foreground antialiased min-h-screen radial-glow-subtle grid-pattern">
        {children}
      </body>
    </html>
  );
}