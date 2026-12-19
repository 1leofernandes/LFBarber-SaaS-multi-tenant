import "@/styles/public-booking-tokens.css";
import { interTight } from "@/lib/fonts/inter-tight";

export default function ContaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${interTight.className} min-h-screen`}
      data-theme="dark"
      style={{
        backgroundColor: "var(--pb-bg)",
        color: "var(--pb-text-primary)",
      }}
    >
      {children}
    </div>
  );
}