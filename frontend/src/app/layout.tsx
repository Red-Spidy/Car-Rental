import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/components/Toast";
import Navbar from "@/components/Navbar";
import AIChatWidget from "@/components/AIChatWidget";
import { WebSocketProvider } from "@/hooks/useWebSocket";

export const metadata: Metadata = {
  title: "SwiftRentals | Premium Car Rental Platform",
  description: "Find and book premium cars or list your own vehicles. Two-sided marketplace for renters and car owners.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <ToastProvider>
            <WebSocketProvider>
              <Navbar />
              <main className="min-h-screen">{children}</main>
              <AIChatWidget />
            </WebSocketProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}