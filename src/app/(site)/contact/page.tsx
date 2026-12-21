import { pageMeta } from "@/lib/seo";
import { ContactForm } from "@/components/site/contact-form";
import { External } from "@/components/site/projects";
import { site } from "@/content/site";


export const metadata = pageMeta("/contact", "Contact", "Contact Olamide Winner Mosobalaje about software engineering roles or a project.");

export default function Contact() {
  return <main id="main" tabIndex={-1} className="wrap inner contact">
    <section>
      <p className="availability">{site.availability.label}</p>
      <p className="eyebrow mt-4">{site.location} · WAT (UTC+1)</p>
      <h1>Let’s talk<span>.</span></h1>
      <p className="intro">I’m interested in full-time software engineering roles. For a private code walkthrough, tell me which project you’d like to explore.</p>
      <div className="meta">
        {site.email && <a className="inline-link" href={"mailto:" + site.email}>{site.email}</a>}
        {site.socials.github && <External href={site.socials.github}>GitHub</External>}
        {site.socials.linkedin && <External href={site.socials.linkedin}>LinkedIn</External>}
      </div>
    </section>
    <ContactForm />
  </main>;
}
