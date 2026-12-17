import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Decks",
  description: "Pick a deck for tonight or build your own from cards you like.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
