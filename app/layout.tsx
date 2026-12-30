import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-schibsted" });

export const metadata: Metadata = {
  title: { default: "StudyPlanner", template: "%s | StudyPlanner" },
  description: "Open-source degree planner. Bring your module handbook and see whether your degree still adds up.",
};

export const viewport: Viewport = { colorScheme: "light", themeColor: "#eff3f7" };

/** The export is built in English with the demo plan. Anyone who will see something else waits a moment instead of seeing it swap. */
const PENDING = `try{if(navigator.language.startsWith("de")||localStorage.getItem("studyplanner:v3:lang")||Object.keys(localStorage).some(function(k){return k.startsWith("studyplanner:v3:")}))document.documentElement.classList.add("pending")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={schibsted.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PENDING }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
