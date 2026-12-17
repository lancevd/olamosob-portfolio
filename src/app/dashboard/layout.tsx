import { ThemeProvider } from "next-themes";
import { Suspense } from "react";
import "./dashboard.css";

export const metadata = {
  title: "Portfolio dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
    <main id="main" className="desk">
      <Suspense fallback={<p role="status">Loading dashboard…</p>}>{children}</Suspense>
    </main>
  </ThemeProvider>;
}
