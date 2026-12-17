import { renderToStaticMarkup } from "react-dom/server";
import { test, expect, vi } from "vitest";
import { RichContent } from "@/components/site/rich-text";

vi.mock("server-only", () => ({}));
function render(child: unknown) {
  return renderToStaticMarkup(<RichContent document={{ type: "doc", content: [child] }} />);
}

test("safe formatting is preserved and markup remains text", () => {
  const html = render({ type: "paragraph", content: [
    { type: "text", text: "<b>Hi</b>", marks: [{ type: "bold" },
      { type: "link", attrs: { href: "https://example.com/" } }] },
  ] });
  expect(html).toContain("<strong>&lt;b&gt;Hi&lt;/b&gt;</strong>");
  expect(html).toContain('rel="noopener noreferrer"');
});

test("rejects unknown nodes, malformed URLs and executable link protocols", () => {
  expect(render({ type: "script" })).toBe("");
  expect(render({ type: "image", attrs: { src: "data:text/html,x", alt: "x" } })).toBe("");
  for (const href of ["javascript:void(0)", "//example.com", "data:text/html,test", "broken"]) {
    expect(render({ type: "text", text: "Bad", marks: [{ type: "link", attrs: { href } }] })).toBe("");
  }
});

test("highlights code on the server without injecting markup", () => {
  const html = render({ type: "codeBlock", attrs: { language: "js" },
    content: [{ type: "text", text: "const tag = '<script>';" }] });
  expect(html).toContain("hljs-keyword");
  expect(html).not.toContain("<script>");
});
