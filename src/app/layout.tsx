import type { Metadata } from "next";
import localFont from "next/font/local";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { unstable_rethrow } from "next/navigation";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/ui/toast";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import AnimatedBackground from "@/components/animated-background";
import { createClient } from "@/lib/supabase/server";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: {
    default: "Campus AI — Autonomous Course Studio",
    template: "%s — Campus AI",
  },
  description:
    "Turn any university syllabus into a structured study workspace with curated lectures, concise revision notes, practice exams, and verifiable certificates.",
  keywords: [
    "AI learning",
    "course generator",
    "syllabus to course",
    "study planner",
    "university LMS",
    "exam preparation",
  ],
  openGraph: {
    title: "Campus AI — Your syllabus, turned into a course you will finish.",
    description:
      "Upload your syllabus PDF and get a structured learning workspace with lectures, notes, practice MCQs, and verifiable certificates.",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let user = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data?.user ?? null;
  } catch (error) {
    unstable_rethrow(error);
    console.warn("Could not retrieve user session in layout:", error);
    user = null;
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${newsreader.variable} ${plusJakarta.variable} ${geistMono.variable} flex min-h-screen flex-col bg-background text-foreground antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
          >
            Skip to main content
          </a>
          <AnimatedBackground />
          <ToastProvider>
            <Navbar user={user} />
            <main id="main-content" className="relative z-10 flex flex-1 flex-col">
              {children}
            </main>
            <Footer />
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
