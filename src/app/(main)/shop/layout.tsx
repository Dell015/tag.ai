import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop",
  description: "Coins, card packs and styles for TagAi.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
