import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Topic deck",
  description: "Debates, dilemmas and stories for the table. No shots needed.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
