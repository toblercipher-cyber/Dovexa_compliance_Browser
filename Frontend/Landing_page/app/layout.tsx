import type { Metadata } from "next";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Devoxa - Enterprise Support Copilot",
  description: "AI-Powered Enterprise Support Copilot with Hybrid RAG and Agentic Orchestration",
  icons: {
    icon: "/Dovexa_logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
