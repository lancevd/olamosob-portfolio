import { sectionNames, type Editable } from "@/schemas/project";
import { StudyLayout } from "./study-layout";
import { RichContent } from "./rich-text";

export function renderSections(project: Editable) {
  return sectionNames.map(key => <RichContent key={key} document={project.sections[key]}/>);
}

export function CaseStudy({ project, next }: { project: Editable; next?: Editable | null }) {
  return <StudyLayout project={project} next={next} sectionsContent={renderSections(project)} />;
}
