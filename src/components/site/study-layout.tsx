import { flows } from "@/content/flows";
import { Cutaway } from "@/components/site/cutaway";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Artwork, External, Stack } from "@/components/site/projects";
import { Shared } from "./project-motion";

const sections = ["problem", "audience", "architecture", "decisions", "challenges", "results"] as const;

import type { Editable } from "@/schemas/project";

export function StudyLayout({ project, next, sectionsContent }: { sectionsContent: React.ReactNode[]; project: Editable; next?: Editable | null }) {
  const { slug } = project;
  const { links, metrics, gallery } = project;
  const flow = project.cover?.key === "concept/" + slug && Object.hasOwn(flows, slug)
    ? flows[slug as keyof typeof flows] : null;
  return <div className="wrap inner study">
    <Link className="inline-link" href="/work"><ArrowLeft size={17}/> All work</Link>
    <h1><Shared slug={slug} part="title"><span className="study-title">{project.title}</span></Shared><span>.</span></h1>
    <p className="intro">{project.tagline}</p>
    <div className="meta">
      <span>{[project.role, project.ownership, project.year].filter(Boolean).join(" / ")}</span>
      {links.live && <External href={links.live}>Visit live site</External>}
      {links.application && <External href={links.application}>Open app</External>}
      {links.repo && <External href={links.repo}>Repository</External>}
      {links.video && <External href={links.video}>Watch demo</External>}
    </div>
    <Stack items={project.stack}/>
    {project.cover && <Shared slug={slug} part="cover"><div className="cover"><Artwork media={project.cover} wide /></div></Shared>}
    {project.cover?.key.startsWith("concept/") && <p className="eyebrow">Concept illustration</p>}
    {!!metrics.length && <dl className="metrics">{metrics.map(({ label, value, note }) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd>{note && <dd className="note">{note}</dd>}</div>)}</dl>}
    {flow && <Cutaway key={slug} flow={flow} />}
    <div className="study-body">
      <aside><nav aria-label="On this page">{sections.map((id, i) =>
        <a key={id} href={"#" + id}><span>0{i+1}</span> {id}</a>)}</nav></aside>
      <article>
        {sections.map((id, index) => <section key={id} id={id}>
          <h2>{id}</h2>
          {sectionsContent[index]}
          {id === "architecture" && project.architectureDiagram && <Artwork media={project.architectureDiagram}/>}
        </section>)}
      </article>
    </div>
    {!!gallery.length && <section className="cards" aria-label="Project gallery">
      {gallery.map((media) => <Artwork key={media.key} media={media}/>)}
    </section>}
    {next && <Link className="closing" href={"/work/" + next.slug}>
      <span className="eyebrow">Next project</span><h2>{next.title} <ArrowRight /></h2>
    </Link>}
  </div>;
}
