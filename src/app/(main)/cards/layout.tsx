import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cards",
  description: "Cards written by other players. Cheer the best ones into the Monthly deck.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
