import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Me",
  description: "Your profile, wallet, saved cards and settings.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
