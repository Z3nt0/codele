import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ThemeProvider } from "@/components/ThemeProvider";
import { MotionProvider } from "@/components/MotionProvider";
import { Toaster } from "@/components/ui/sonner";
import { isGithubSignInEnabled } from "@/lib/auth/server";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Codele",
  description: "A daily word game for developers.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfd" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <MotionProvider>
            <div className="flex min-h-dvh flex-col">
              <Navbar githubEnabled={isGithubSignInEnabled()} />
              <main className="flex flex-1 flex-col">{children}</main>
              <Footer />
            </div>
            <Toaster
              position="top-center"
              offset={72}
              mobileOffset={{ top: 72, left: 0, right: 0 }}
              toastOptions={{
                unstyled: true,
                classNames: {
                  toast:
                    "!right-0 !left-0 mx-auto flex !w-fit items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-lg",
                },
              }}
            />
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
