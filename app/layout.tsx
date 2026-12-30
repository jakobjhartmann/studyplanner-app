import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

export const metadata: Metadata = {
  title: { default: "StudyPlanner", template: "%s | StudyPlanner" },
  description: "Studienplaner für BWL an der Uni Münster, der die Prüfungsordnung kennt.",
};

export const viewport: Viewport = { colorScheme: "light", themeColor: "#eff3f7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={schibsted.variable}>
      <body>{children}</body>
    </html>
  );
}
