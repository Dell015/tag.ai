import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What TagAi keeps about you, why, and how to have it deleted.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
