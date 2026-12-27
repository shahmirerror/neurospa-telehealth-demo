import type { Metadata } from "next";
import Shell from "@/components/shell";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "NeuroSpa | Telehealth concept",
    template: "%s · NeuroSpa Demo",
  },
  description:
    "Independent interactive concept for virtual neurology scheduling. Sample data only.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
