// LIVO-061 — Fonte do fluxo público de agendamento (livobarber.com.br/[slug]/**).
import { Inter_Tight } from "next/font/google";

export const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-inter-tight",
  display: "swap",
});