import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Actions } from "@/components/site/shell";
import { Figure } from "@/components/site/figure";
import { Closing, External, Projects } from "@/components/site/projects";
import { site } from "@/content/site";
import { catalog } from "@/lib/projects/catalog";

export const metadata = pageMeta("/", site.title, site.hero.subhead);

export default async function Home() {
  const projects = await catalog(true);
  const lead = projects?.find((p) => p.links.live);
  return (
    <main id="main" tabIndex={-1} className="wrap home">
      <div className="grid-shell">
        <section>
          <p className="availability">{site.availability.label}</p>
          <h1>{site.hero.headline}<span>.</span></h1>
          <p className="intro">{site.hero.subhead}</p>
          <Actions />
          {lead?.links.live && <div className="live"><External href={lead.links.live}>Visit {lead.title} live</External></div>}
        </section>
        <Figure />
      </div>
      <section className="block-section">
        <div className="section-top">
          <h2>Selected work<span>.</span></h2>
          <Link className="inline-link" href="/work">All work <ArrowRight size={18}/></Link>
        </div>
        <Projects projects={projects} />
      </section>
      <p className="stack-line">{site.stackLine.slice(0, 7).join("  /  ")}</p>
      <section className="bio">
        <h2>About me<span>.</span></h2>
        <div><p>{site.aboutShort}</p><Link className="inline-link" href="/about">My approach and experience <ArrowRight size={18}/></Link></div>
      </section>
      {site.testimonials.map((item) => <blockquote key={item.quote}>{item.quote}
        <cite>{item.name}, {item.role} at {item.company}</cite></blockquote>)}
      <Closing />
    </main>
  );
}
