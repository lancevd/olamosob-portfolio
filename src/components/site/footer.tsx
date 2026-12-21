import { CookieLink } from "./consent";
import { ResumeLink } from "./resume-link";
import { ArrowUp } from "lucide-react";
import { brand, site } from "@/content/site";

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <span>© {brand}</span>
        {site.socials.github && <a href={site.socials.github} rel="noopener noreferrer">GitHub</a>}
        {site.socials.linkedin && <a href={site.socials.linkedin} rel="noopener noreferrer">LinkedIn</a>}
        {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
        <ResumeLink />
        <CookieLink />
        <a href="#top">Back to top <ArrowUp size={15} /></a>
      </div>
    </footer>
  );
}
