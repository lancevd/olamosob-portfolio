import { hasResume } from "@/lib/storage/resume";
import { Shell } from "@/components/site/shell";
import { Footer } from "@/components/site/footer";
import { catalog } from "@/lib/projects/catalog";
import "./motion.css";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [published, available] = await Promise.all([catalog(), hasResume().catch(() => false)]);
  const projects = published?.map(({ slug, title, tagline }) => ({ slug, title, tagline })) ?? null;
  return <Shell projects={projects} resumeAvailable={available}>{children}<Footer /></Shell>;
}
