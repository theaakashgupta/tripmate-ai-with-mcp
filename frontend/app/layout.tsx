import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TripMate AI",
  description: "Multi-agent travel planner with LangGraph and MCP",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
