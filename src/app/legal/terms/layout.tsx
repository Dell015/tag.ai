import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for using TagAi, coins and payments.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
