import { pageMeta } from "@/lib/seo";
import { ResumeLink } from "@/components/site/resume-link";
import { site } from "@/content/site";
import { Figure } from "@/components/site/figure";
import { Closing, Stack } from "@/components/site/projects";


export const metadata = pageMeta("/about", "About", site.aboutShort);

export default function About() {
  return <main id="main" tabIndex={-1} className="wrap inner">
    <div className="grid-shell">
      <section>
        <p className="eyebrow">Software engineering / {site.location}</p>
        <h1>{site.name}<span>.</span></h1>
        <p className="intro">{site.aboutShort}</p>
      </section>
      <Figure />
    </div>
    <section className="bio">
      <h2>How I work<span>.</span></h2>
      <div>
        <p>I like to start with a task someone needs to finish. For a tutor, that might mean getting an assessment to an entire cohort. For a seller, it might mean turning a conversation into a custom order.</p>
        <p>I’ve built both workflows as a solo developer, designing the screens, writing the APIs and modeling the data behind them. I’m looking for a full-time role where I can work across the stack and stay close to the people using the product.</p>
        <ResumeLink label="Download résumé"/>
        <div className="meta">
          {site.socials.github && <a className="inline-link" href={site.socials.github} rel="noopener noreferrer">GitHub ↗</a>}
          {site.socials.linkedin && <a className="inline-link" href={site.socials.linkedin} rel="noopener noreferrer">LinkedIn ↗</a>}
        </div>
      </div>
    </section>
    <section className="bio"><h2>My stack<span>.</span></h2><Stack items={site.stackLine} /></section>
    <Closing />
  </main>;
}
