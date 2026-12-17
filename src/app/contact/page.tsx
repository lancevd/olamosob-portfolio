import { ContactForm } from "@/components/site/contact-form";
import { External } from "@/components/site/projects";
import { site } from "@/content/site";

export const metadata = { title: "Contact | Olamide Winner Mosobalaje" };

export default function Contact() {
  return <main id="main" tabIndex={-1} className="wrap inner contact">
    <section>
      <p className="availability">{site.availability.label}</p>
      <h1>Let’s talk<span>.</span></h1>
      <p className="intro">I’m interested in full-time software engineering roles with a focus on product and user experience.</p>
      <div className="meta">
        {site.email && <a href={"mailto:" + site.email}>{site.email}</a>}
        {site.socials.github && <External href={site.socials.github}>GitHub</External>}
        {site.socials.linkedin && <External href={site.socials.linkedin}>LinkedIn</External>}
      </div>
      <p className="notice">Form preview only. Sending is disabled. Nothing you enter is saved or delivered.</p>
    </section>
    <ContactForm />
  </main>;
}
