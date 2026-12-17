import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Get started",
  description: "Make your TagAi account in under a minute.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
