import "server-only";
import { Fragment, type ReactNode } from "react";
import Image from "next/image";
import { common, createLowlight } from "lowlight";
import { richTextSchema, type RichText } from "@/schemas/project";

const syntax = createLowlight(common);
type Token = ReturnType<typeof syntax.highlight>["children"][number];

function token(value: Token, index: number): ReactNode {
  if (value.type === "text") return value.value;
  if (value.type !== "element" || value.tagName !== "span") return null;
  const names = value.properties.className;
  return <span key={index} className={Array.isArray(names) ? names.join(" ") : undefined}>
    {value.children.map(token)}
  </span>;
}

function render(node: RichText["content"][number], index: number): ReactNode {
  const { content, attrs } = node;
  if (node.type === "codeBlock") {
    const code = content?.map((part) => part.text ?? "").join("") ?? "";
    const lang = attrs?.language;
    return <pre key={index}><code>{lang && syntax.registered(lang)
      ? syntax.highlight(lang, code).children.map(token) : code}</code></pre>;
  }
  const children = content?.map(render);
  switch (node.type) {
    case "text": {
      let result: ReactNode = node.text;
      for (const mark of node.marks ?? []) {
        switch (mark.type) {
          case "bold": result = <strong>{result}</strong>; break;
          case "italic": result = <em>{result}</em>; break;
          case "code": result = <code>{result}</code>; break;
          case "link": result = <a href={mark.attrs.href} rel="noopener noreferrer">{result}</a>; break;
        }
      }
      return <Fragment key={index}>{result}</Fragment>;
    }
    case "paragraph": return <p key={index}>{children}</p>;
    case "heading": return attrs?.level === 2 ? <h2 key={index}>{children}</h2> : <h3 key={index}>{children}</h3>;
    case "bulletList": return <ul key={index}>{children}</ul>;
    case "orderedList": return <ol key={index} start={attrs?.start}>{children}</ol>;
    case "listItem": return <li key={index}>{children}</li>;
    case "blockquote": return <blockquote key={index}>{children}</blockquote>;
    case "horizontalRule": return <hr key={index}/>;
    case "image": return attrs?.src && attrs.alt ?
      <Image key={index} className="inline-image" src={attrs.src} alt={attrs.alt} width={960} height={600} unoptimized /> : null;
  }
}

export function RichContent({ document }: { document: unknown }) {
  const parsed = richTextSchema.safeParse(document);
  return parsed.success ? <>{parsed.data.content.map(render)}</> : null;
}
