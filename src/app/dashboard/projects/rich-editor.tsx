"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import type { Media, RichText } from "@/schemas/project";

export default function RichEditor({ name, value, images, change }: {
  name: string; value: RichText; images: Media[]; change: (doc: RichText) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({
      heading: { levels: [2,3] }, strike: false, underline: false, hardBreak: false,
      link: { openOnClick: false, autolink: false }, trailingNode: false,
    }), Image],
    editorProps: { attributes: { "aria-label": name, role: "textbox", "aria-multiline": "true" } },
    content: value,
    onUpdate: ({ editor }) => change(editor.getJSON() as RichText),
  });
  if (!editor) return <p>Loading editor…</p>;
  const chain = () => editor.chain().focus();
  const tools = {
    H2: () => chain().toggleHeading({ level: 2 }).run(),
    H3: () => chain().toggleHeading({ level: 3 }).run(),
    Bold: () => chain().toggleBold().run(), Italic: () => chain().toggleItalic().run(),
    Code: () => chain().toggleCode().run(), Block: () => chain().toggleCodeBlock().run(),
    Bullets: () => chain().toggleBulletList().run(), Numbered: () => chain().toggleOrderedList().run(),
    Quote: () => chain().toggleBlockquote().run(), Rule: () => chain().setHorizontalRule().run(),
    Link: () => {
      const href = window.prompt("Link URL (leave empty to remove)", editor.getAttributes("link").href ?? "");
      if (href === "") chain().extendMarkRange("link").unsetLink().run();
      else if (href && /^(https?:\/\/|mailto:)/i.test(href)) chain().extendMarkRange("link").setLink({ href }).run();
    },
  };
  return <div className="rich-box">
    <div className="rich-tools">{Object.entries(tools).map(([name, run]) =>
      <button type="button" key={name} onClick={run}>{name}</button>)}
      <select aria-label="Insert uploaded image" value="" onChange={e => {
        const file = images.find(image => image.key === e.target.value);
        if (file) chain().setImage({ src: file.url, alt: file.alt }).run();
      }}>
        <option value="">Image</option>
        {images.filter(file => file.alt && file.url.startsWith("https://")).map(file =>
          <option key={file.key} value={file.key}>{file.alt}</option>)}
      </select>
    </div>
    <EditorContent editor={editor}/>
  </div>;
}
