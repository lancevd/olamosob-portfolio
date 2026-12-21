import { pageMeta } from "@/lib/seo";
import { ResumeLink } from "@/components/site/resume-link";
import { site } from "@/content/site";
import { Closing, Stack } from "@/components/site/projects";


export const metadata = pageMeta("/about", "About", site.aboutShort);

export default function About() {
  return <main id="main" tabIndex={-1} className="wrap inner">
    <section className="about-intro">
      <p className="eyebrow">Software engineering / {site.location} · WAT (UTC+1)</p>
      <h1>{site.name}<span>.</span></h1>
      <p className="intro">{site.aboutShort}</p>
    </section>
    <section className="bio">
      <h2>My approach<span>.</span></h2>
      <div>
        <p>I like to start with a task someone needs to finish. For a tutor, that might mean getting an assessment to an entire cohort. For a seller, it might mean turning a conversation into a custom order.</p>
        <p>I’ve built both workflows as a solo developer, designing the screens, writing the APIs and modeling the data behind them. I’m open to remote and hybrid roles where I can work across the stack and stay close to the people using the product.</p>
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
