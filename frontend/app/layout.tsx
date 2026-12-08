import "@fontsource-variable/inter";
import "./globals.css";
import type { Metadata } from "next";
import { AppShell } from "@/components/shell/app-shell";
import { StoreProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "OrderMind AI · Intelligent order operations",
  description:
    "Autonomous B2B order desk. Messy messages in, verified transactions out, with human approval on every commitment.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
