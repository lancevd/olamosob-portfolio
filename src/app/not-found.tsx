import Link from "next/link";

export default function NotFound() {
  return <main className="wrap inner" id="main" tabIndex={-1}>
    <p className="eyebrow">Error 404</p>
    <h1>Page not found<span>.</span></h1>
    <Link href="/work" className="inline-link">Browse projects</Link>
  </main>;
}
