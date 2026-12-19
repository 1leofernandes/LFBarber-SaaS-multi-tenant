// LIVO-032-A — Poppins (landing / institucional). Inter Tight lives in ./fonts/inter-tight.ts
// so client bundles do not pull both next/font modules (Turbopack requirement).
import { Poppins } from "next/font/google";

export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-poppins",
  display: "swap",
});