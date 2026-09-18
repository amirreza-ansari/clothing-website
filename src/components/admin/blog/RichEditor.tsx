"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import type { BlogNode } from "@/types/blog";
import MediaUpload from "@/components/admin/MediaUpload";
const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3, 4] },
    link: {
      openOnClick: false,
      protocols: ["https"],
      HTMLAttributes: { rel: "noopener noreferrer" },
    },
  }),
  Image,
  TableKit.configure({ table: { resizable: false } }),
];
export default function RichEditor({
  value,
  onChange,
}: {
  value: BlogNode;
  onChange: (node: BlogNode) => void;
}) {
  const [panel, setPanel] = useState<"image" | "link" | null>(null),
    [url, setUrl] = useState(""),
    [alt, setAlt] = useState(""),
    [caption, setCaption] = useState("");
  const { pending } = useFormStatus();
  const editor = useEditor({
    extensions,
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        dir: "rtl",
        "aria-label": "متن مقاله",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as BlogNode),
  });
  useEffect(() => {
    editor?.setEditable(!pending);
  }, [editor, pending]);
  if (!editor)
    return <p className="p-6 text-sm">در حال آماده‌سازی ویرایشگر…</p>;
  const controls = [
    {
      label: "متن",
      active: editor.isActive("paragraph"),
      run: () => editor.chain().focus().setParagraph().run(),
    },
    {
      label: "عنوان ۲",
      active: editor.isActive("heading", { level: 2 }),
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "عنوان ۳",
      active: editor.isActive("heading", { level: 3 }),
      run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: "درشت",
      active: editor.isActive("bold"),
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "مورب",
      active: editor.isActive("italic"),
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "زیرخط",
      active: editor.isActive("underline"),
      run: () => editor.chain().focus().toggleUnderline().run(),
    },
    {
      label: "فهرست",
      active: editor.isActive("bulletList"),
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "شماره‌دار",
      active: editor.isActive("orderedList"),
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "نقل‌قول",
      active: editor.isActive("blockquote"),
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "جدول",
      active: editor.isActive("table"),
      run: () =>
        editor
          .chain()
          .focus()
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run(),
    },
    {
      label: "واگرد",
      active: false,
      run: () => editor.chain().focus().undo().run(),
    },
    {
      label: "بازانجام",
      active: false,
      run: () => editor.chain().focus().redo().run(),
    },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div
        className="flex flex-wrap gap-1 border-b border-border bg-muted/30 p-3"
        role="toolbar"
        aria-label="قالب‌بندی مقاله"
      >
        {controls.map((c) => (
          <button
            type="button"
            key={c.label}
            aria-pressed={c.active}
            onClick={c.run}
            className={`rounded-lg px-3 py-2 text-xs ${c.active ? "bg-primary text-white" : "hover:bg-muted"}`}
          >
            {c.label}
          </button>
        ))}
        <button
          className="rounded-lg px-3 py-2 text-xs"
          type="button"
          onClick={() => {
            setUrl("");
            setPanel("image");
          }}
        >
          تصویر
        </button>
        <button
          className="rounded-lg px-3 py-2 text-xs"
          type="button"
          onClick={() => {
            setUrl(editor.getAttributes("link").href || "");
            setPanel("link");
          }}
        >
          پیوند / محصول
        </button>
        {editor.isActive("link") && (
          <button
            type="button"
            className="px-3 text-xs"
            onClick={() => editor.chain().focus().unsetLink().run()}
          >
            حذف پیوند
          </button>
        )}
        {editor.isActive("table") && (
          <>
            <button
              type="button"
              className="px-3 text-xs"
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              افزودن سطر
            </button>
            <button
              type="button"
              className="px-3 text-xs"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
            >
              افزودن ستون
            </button>
            <button
              type="button"
              className="px-3 text-xs"
              onClick={() => editor.chain().focus().deleteRow().run()}
            >
              حذف سطر
            </button>
            <button
              type="button"
              className="px-3 text-xs"
              onClick={() => editor.chain().focus().deleteColumn().run()}
            >
              حذف ستون
            </button>
            <button
              type="button"
              className="px-3 text-xs text-destructive"
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              حذف جدول
            </button>
          </>
        )}
      </div>
      {panel && (
        <div className="space-y-3 border-b border-border bg-muted/20 p-5">
          {panel === "image" ? (
            <>
              <MediaUpload
                hint="حداکثر ۱۰ مگابایت · تصویر داخل مقاله"
                value={url}
                onChange={setUrl}
              />
              <label className="block text-xs">
                متن جایگزین تصویر
                <input value={alt} onChange={(e) => setAlt(e.target.value)} />
              </label>
              <label className="block text-xs">
                زیرنویس تصویر
                <input
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                />
              </label>
            </>
          ) : (
            <label className="block text-xs">
              نشانی پیوند یا صفحه محصول
              <input
                dir="ltr"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="/product/…"
              />
            </label>
          )}
          <div className="flex gap-2">
            <button
              className="admin-button"
              type="button"
              disabled={!url}
              onClick={() => {
                if (panel === "image")
                  editor
                    .chain()
                    .focus()
                    .setImage({ src: url, alt, title: caption })
                    .run();
                else
                  editor
                    .chain()
                    .focus()
                    .extendMarkRange("link")
                    .setLink({ href: url })
                    .run();
                setPanel(null);
              }}
            >
              درج
            </button>
            <button
              type="button"
              className="admin-secondary"
              onClick={() => setPanel(null)}
            >
              بستن
            </button>
          </div>
        </div>
      )}
      <div className="blog-prose">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
