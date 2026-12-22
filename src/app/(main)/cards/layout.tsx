import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cards",
  description: "Cards written by other players.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
