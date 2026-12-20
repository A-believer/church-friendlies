import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import Preferences from "@/components/Preferences";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Church Friendlies — Bible Quiz Games",
  description:
    "Quick, timed Bible questions for novice to expert Christians. Play solo or battle believers worldwide and lift your church up the leaderboard.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${nunito.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('churchfriendlies.theme');document.documentElement.dataset.theme=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}catch(e){}` }} />
      </head>
      <body className="min-h-full font-sans">
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-8 pt-4">
          {children}
          <Preferences />
        </main>
      </body>
    </html>
  );
}
