import { Actions } from "@/components/site/shell";
import { Figure } from "@/components/site/figure";
import { site } from "@/content/site";

export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="wrap grid-shell">
      <section>
        <p className="availability">{site.availability.label}</p>
        <h1>{site.hero.headline}<span>.</span></h1>
        <p className="intro">{site.hero.subhead}</p>
        <Actions />
      </section>
      <Figure />
    </main>
  );
}
