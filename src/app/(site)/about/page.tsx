import { pageMeta } from "@/lib/seo";
import { ResumeLink } from "@/components/site/resume-link";
import { site } from "@/content/site";
import { Closing, Stack } from "@/components/site/projects";
import { publishedExperience } from "@/lib/experience";


export const metadata = pageMeta("/about", "About", site.aboutShort);

const month = new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" });
const formatMonth = (value: string) => month.format(new Date(value + "-01T00:00:00Z"));

export default async function About() {
  const entries = process.env.MONGODB_URI ? await publishedExperience().catch(() => []) : [];
  return <main id="main" tabIndex={-1} className="wrap inner">
    <section className="about-intro">
      <p className="eyebrow">Software engineering / {site.location} · WAT (UTC+1)</p>
      <h1>{site.name}<span>.</span></h1>
      <p className="intro">{site.aboutShort}</p>
    </section>
    <section className="bio">
      <h2>My approach<span>.</span></h2>
      <div>
        <p>I start by asking clients to walk me through the problem. Where does work stall? What do people have to do twice? What would a better day look like for the people using the product?</p>
        <p>Those answers shape what I build. I sketch the steps a user takes, work out what the system needs to handle behind the scenes, then build and test both together. After launch, I use feedback from the people doing the work to decide what to improve next.</p>
        <ResumeLink label="Download résumé"/>
        <div className="meta">
          {site.socials.github && <a className="inline-link" href={site.socials.github} rel="noopener noreferrer">GitHub ↗</a>}
          {site.socials.linkedin && <a className="inline-link" href={site.socials.linkedin} rel="noopener noreferrer">LinkedIn ↗</a>}
        </div>
      </div>
    </section>
    {entries.length > 0 && <section className="bio career" id="experience" aria-labelledby="career-title">
      <h2 id="career-title">Experience<span>.</span></h2>
      <ol>{entries.map(({ organization, role, start, end }, index) =>
        <li key={index}>
          <div><h3>{organization}</h3><div>{role}</div></div>
          <small><time dateTime={start}>{formatMonth(start)}</time> – {end
            ? <time dateTime={end}>{formatMonth(end)}</time>
            : <strong>Present</strong>}</small>
        </li>)}</ol>
    </section>}
    <section className="bio"><h2>My stack<span>.</span></h2><Stack items={site.stackLine} /></section>
    <Closing />
  </main>;
}
