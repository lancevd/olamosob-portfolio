import { displayCover } from "@/content/covers";
import Image from "next/image";
import { ProjectImage, Shared, Spotlight } from "./project-motion";
import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import type { Media, Project } from "@/schemas/project";


export function Artwork({ media, wide = false, priority = wide, full = false, eager = false }: { media: Media; wide?: boolean; priority?: boolean; full?: boolean; eager?: boolean }) {
  const Cover = wide ? Image : ProjectImage;
  return (
    <Cover className="art" src={media.url} alt={media.alt} width={media.width} height={media.height}
      preload={wide} loading={wide ? undefined : priority || eager ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
      sizes={wide || full ? "(max-width: 1200px) 92vw, 1120px" : "(max-width: 760px) 92vw, 540px"}
      placeholder={!wide && media.blurDataURL ? "blur" : "empty"} blurDataURL={wide ? undefined : media.blurDataURL}
      unoptimized={!media.url.startsWith("/") && !media.url.startsWith(process.env.R2_PUBLIC_URL?.replace(/\/$/, "") + "/projects/")} />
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

export function Projects({ projects, listing = false }: { projects: Project[] | null; listing?: boolean }) {
  if (!projects) return <p role="status" className="notice">Projects are temporarily unavailable. Please try again later.</p>;
  if (!projects.length) return <p className="notice">No projects have been published yet.</p>;
  const cards = projects.map((project, index) => (
    <article className="project" key={project.slug}>
      <Link href={`/work/${project.slug}`} className="project-link">
        <Shared slug={project.slug} part="cover"><Spotlight><Artwork media={displayCover(project.slug, project.cover)} eager={index < 4} priority={listing && index === 0} /></Spotlight></Shared>
        <h3><Shared slug={project.slug} part="title"><span>{project.title}</span></Shared><ArrowRight aria-hidden /></h3>
      </Link>
      <p>{project.tagline}</p>
      <Stack items={project.stack} />
    </article>
  ));
  return <div className="cards">{cards}</div>;
}

export function Closing() {
  return <div className="closing">
    <h2>Have a role in mind?</h2>
    <Link href="/contact" className="inline-link">Get in touch <ArrowRight /></Link>
  </div>;
}
