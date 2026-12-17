import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help",
  description: "How to play TagAi, and answers to common questions.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
