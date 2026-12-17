import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Game",
  description: "A TagAi game in progress.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
