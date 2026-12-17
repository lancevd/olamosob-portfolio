import { flows } from "@/content/flows";
import { Cutaway } from "@/components/site/cutaway";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { catalog, caseStudy } from "@/lib/projects/catalog";
import { Artwork, External, Stack } from "@/components/site/projects";
import { RichContent } from "@/components/site/rich-text";

const sections = ["problem", "audience", "architecture", "decisions", "challenges", "results"] as const;

export async function generateStaticParams() {
  const projects = await catalog();
  // Cache Components requires a validation parameter even with an empty database.
  return projects?.length ? projects.map(({ slug }) => ({ slug })) : [{ slug: "__placeholder__" }];
}

export default async function Study({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  if (slug === "__placeholder__") notFound();
  const project = await caseStudy(slug);
  if (project === null) notFound();
  if (!project) return <main className="wrap inner" id="main" tabIndex={-1}>
    <h1>Work unavailable<span>.</span></h1><p>Please try again later.</p>
  </main>;
  const projects = await catalog();
  const next = projects && projects.length > 1
    ? projects[(projects.findIndex((item) => item.slug === slug) + 1) % projects.length] : null;
  const { links, metrics, gallery } = project;
  const flow = project.cover.key === "concept/" + slug && Object.hasOwn(flows, slug)
    ? flows[slug as keyof typeof flows] : null;
  return <main className="wrap inner study" id="main" tabIndex={-1}>
    <Link className="inline-link" href="/work"><ArrowLeft size={17}/> All work</Link>
    <h1>{project.title}<span>.</span></h1>
    <p className="intro">{project.tagline}</p>
    <div className="meta">
      <span>{[project.role, project.ownership, project.year].filter(Boolean).join(" / ")}</span>
      {links.live && <External href={links.live}>Visit live site</External>}
      {links.application && <External href={links.application}>Open app</External>}
      {links.repo && <External href={links.repo}>Repository</External>}
      {links.video && <External href={links.video}>Watch demo</External>}
    </div>
    <Stack items={project.stack}/>
    <div className="cover"><Artwork media={project.cover} wide /></div>
    {project.cover.key.startsWith("concept/") && <p className="eyebrow">Concept illustration</p>}
    {!!metrics.length && <dl className="metrics">{metrics.map(({ label, value, note }) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd>{note && <dd className="note">{note}</dd>}</div>)}</dl>}
    {flow && <Cutaway key={slug} flow={flow} />}
    <div className="study-body">
      <aside><nav aria-label="On this page">{sections.map((id, i) =>
        <a key={id} href={"#" + id}><span>0{i+1}</span> {id}</a>)}</nav></aside>
      <article>
        {sections.map((id) => <section key={id} id={id}>
          <h2>{id}</h2>
          <RichContent document={project.sections[id]}/>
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
  </main>;
}
