import { Shell } from "@/components/site/shell";
import { Footer } from "@/components/site/footer";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}<Footer /></Shell>;
}
