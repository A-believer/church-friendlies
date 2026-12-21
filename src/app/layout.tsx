import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import Preferences from "@/components/Preferences";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Church Friendlies — Bible Quiz Games",
  description:
    "Know the Word? Put your Bible knowledge to the test with quick quizzes and friendly church vs church challenges. Play, discover, and help your church rise.",
  openGraph: {
    title: "Church Friendlies — Play the Word",
    description: "Five questions. One friendly challenge. Test your Bible knowledge and help your church rise.",
    type: "website",
  },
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
        <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-4 pb-8 pt-4 md:px-8 md:pt-8">
          {children}
          <Preferences />
        </main>
      </body>
    </html>
  );
}
