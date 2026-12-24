import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Nunito } from "next/font/google";
import Preferences from "@/components/Preferences";
import LanguageSelector from "@/components/LanguageSelector";
import ProgressSync from "@/components/ProgressSync";
import MusicPlayer from "@/components/MusicPlayer";
import VisitTracker from "@/components/VisitTracker";
import AppMotion from "@/components/AppMotion";
import NavigationLoader from "@/components/NavigationLoader";
import AccountCenter from "@/components/AccountCenter";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import XpCelebration from "@/components/XpCelebration";
import ReferralCenter from "@/components/ReferralCenter";
import ProgressSharePrompt from "@/components/ProgressShare";
import SupportPrompt from "@/components/AppSupport";
import AppReminders from "@/components/AppReminders";
import { LanguageProvider } from "@/components/LanguageProvider";
import Link from "next/link";
import "./globals.css";
import "./story-mode.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://church-friendlies.vercel.app"),
  title: "Church Friendlies — Bible Quiz Games",
  description:
    "Know the Word? Put your Bible knowledge to the test with quick quizzes and friendly church vs church challenges. Play, discover, and help your church rise.",
  openGraph: {
    title: "Church Friendlies — Play the Word",
    description: "Five questions. One friendly challenge. Test your Bible knowledge and help your church rise.",
    type: "website",
    images: [{ url: "/promos/church-friendlies-social.png", width: 1200, height: 630, alt: "Church Friendlies Bible quiz artwork with a stained-glass book" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Church Friendlies — Bible Quiz Games",
    description: "Five questions. One friendly challenge.",
    images: ["/promos/church-friendlies-social.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5fc" },
    { media: "(prefers-color-scheme: dark)", color: "#141425" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${nunito.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('churchfriendlies.theme');document.documentElement.dataset.theme=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}catch(e){}` }} />
      </head>
      <body className="min-h-full font-sans">
        <Suspense fallback={children}>
        <LanguageProvider>
        <NavigationLoader />
        <Suspense fallback={null}><VisitTracker /></Suspense>
        <ProgressSync />
        <Suspense fallback={null}><AccountCenter /></Suspense>
        <XpCelebration />
        <ReferralCenter />
        <ProgressSharePrompt />
        <Suspense fallback={null}><SupportPrompt /></Suspense>
        <Suspense fallback={null}><AnalyticsTracker /></Suspense>
        <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-4 pb-8 pt-4 md:px-8 md:pt-8">
          <AppMotion>{children}</AppMotion>
          <footer className="mt-6 flex items-end justify-between">
            <Link href="/privacy" className="text-sm font-semibold text-slate-500">Privacy</Link>
            <div className="flex items-center gap-3"><AppReminders /><MusicPlayer /><LanguageSelector /><Preferences /></div>
          </footer>
        </main>
        </LanguageProvider>
        </Suspense>
      </body>
    </html>
  );
}
