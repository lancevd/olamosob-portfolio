import { ProjectImage, Shared, Spotlight } from "./project-motion";
import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import type { Media, Project } from "@/schemas/project";
import { Filter } from "./filter";

export function Artwork({ media, wide = false }: { media: Media; wide?: boolean }) {
  return (
    <ProjectImage className="art" src={media.url} alt={media.alt} width={media.width} height={media.height}
      loading={wide ? "eager" : "lazy"} fetchPriority={wide ? "high" : "auto"}
      sizes={wide ? "(max-width: 1200px) 92vw, 1120px" : "(max-width: 760px) 92vw, 540px"}
      placeholder={media.blurDataURL ? "blur" : "empty"} blurDataURL={media.blurDataURL} unoptimized={!media.url.startsWith("/")} />
  );
}

export function Stack({ items }: { items: string[] }) {
  return <ul className="tags">{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

export function External({ href, children }: { href: string; children: React.ReactNode }) {
  return <a className="inline-link" href={href} target="_blank" rel="noopener noreferrer">
    {children} <ArrowUpRight size={17} aria-hidden />
  </a>;
}

export function Projects({ projects, filter = false }: { projects: Project[] | null; filter?: boolean }) {
  if (!projects) return <p role="status" className="notice">Projects are temporarily unavailable. Please try again later.</p>;
  if (!projects.length) return <p className="notice">No projects have been published yet.</p>;
  const cards = projects.map((project) => (
    <article className="project" key={project.slug}>
      <Link href={`/work/${project.slug}`} className="project-link">
        <Shared slug={project.slug} part="cover"><Spotlight><Artwork media={project.cover} /></Spotlight></Shared>
        <h3><Shared slug={project.slug} part="title"><span>{project.title}</span></Shared><ArrowUpRight aria-hidden /></h3>
      </Link>
      <p>{project.tagline}</p>
      <Stack items={project.stack} />
    </article>
  ));
  return filter ? <Filter stacks={projects.map((p) => p.stack)}>{cards}</Filter> :
    <div className="cards">{cards}</div>;
}

export function Closing() {
  return <div className="closing">
    <h2>Have a role in mind?</h2>
    <Link href="/contact" className="inline-link">Get in touch <ArrowRight /></Link>
  </div>;
}
