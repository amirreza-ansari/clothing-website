"use client";
import { useEffect, useRef, useState } from "react";
import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import type { SelectionBookmark } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import type { BlogNode, BlogProduct } from "@/types/blog";
import MediaUpload from "@/components/admin/MediaUpload";
import { useActionFormBusy } from "@/components/admin/ActionForm";
import { safeLink } from "@/lib/admin-validation";
import ProductPicker from "./ProductPicker";
import { ProductCardNode } from "./ProductCardNode";

function allowedUrl(url: string) {
  try {
    return Boolean(safeLink(url));
  } catch {
    return false;
  }
}
const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3, 4] },
    link: {
      openOnClick: false,
      defaultProtocol: "https",
      isAllowedUri: allowedUrl,
      HTMLAttributes: { rel: "noopener noreferrer" },
    },
  }),
  Image,
  ProductCardNode,
  TableKit.configure({ table: { resizable: false } }),
];
export default function RichEditor({
  value,
  onChange,
  onPanelChange,
  onReady,
}: {
  value: BlogNode;
  onChange: (node: BlogNode) => void;
  onPanelChange?: (open: boolean) => void;
  onReady?: (body: BlogNode) => void;
}) {
  const [panel, setPanel] = useState<"image" | "link" | "product" | null>(null);
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [linkText, setLinkText] = useState("");
  const [insertLinkText, setInsertLinkText] = useState(false);
  const [editingImage, setEditingImage] = useState(false);
  const [error, setError] = useState("");
  const selection = useRef<SelectionBookmark | null>(null);
  const busy = useActionFormBusy();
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
    onCreate: ({ editor }) => {
      // Apply schema defaults and the trailing paragraph before establishing the
      // saved baseline. A later selection must not look like a user edit.
      editor.commands.command(({ tr }) => {
        tr.setMeta("preventUpdate", true).setMeta("addToHistory", false);
        return true;
      });
      onReady?.(editor.getJSON() as BlogNode);
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as BlogNode),
  });
  // Selection changes do not emit onUpdate. Subscribe explicitly so toolbar
  // state and table/image controls follow the caret without modifying content.
  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? {
            paragraph: editor.isActive("paragraph"),
            h2: editor.isActive("heading", { level: 2 }),
            h3: editor.isActive("heading", { level: 3 }),
            h4: editor.isActive("heading", { level: 4 }),
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            underline: editor.isActive("underline"),
            bulletList: editor.isActive("bulletList"),
            orderedList: editor.isActive("orderedList"),
            blockquote: editor.isActive("blockquote"),
            table: editor.isActive("table"),
            link: editor.isActive("link"),
            image: editor.isActive("image"),
            product: editor.isActive("productCard"),
            undo: editor.can().undo(),
            redo: editor.can().redo(),
          }
        : null,
  }) ?? {
    paragraph: true,
    h2: false,
    h3: false,
    h4: false,
    bold: false,
    italic: false,
    underline: false,
    bulletList: false,
    orderedList: false,
    blockquote: false,
    table: false,
    link: false,
    image: false,
    product: false,
    undo: false,
    redo: false,
  };
  useEffect(() => {
    editor?.setEditable(!busy && !panel, false);
  }, [editor, busy, panel]);
  if (!editor)
    return <p className="p-6 text-sm">در حال آماده‌سازی ویرایشگر…</p>;

  function openPanel(kind: "image" | "link" | "product") {
    if (!editor || busy) return;
    selection.current = editor.state.selection.getBookmark();
    setError("");
    if (kind === "image") {
      const editing = editor.isActive("image");
      const attrs = editing ? editor.getAttributes("image") : {};
      setEditingImage(editing);
      setUrl(String(attrs.src ?? ""));
      setAlt(String(attrs.alt ?? ""));
      setCaption(String(attrs.title ?? ""));
    } else if (kind === "link") {
      setUrl(String(editor.getAttributes("link").href ?? ""));
      setInsertLinkText(
        editor.state.selection.empty && !editor.isActive("link"),
      );
      setLinkText("");
    }
    setPanel(kind);
    onPanelChange?.(true);
  }
  function closePanel() {
    if (busy) return;
    setPanel(null);
    onPanelChange?.(false);
    setError("");
    editor?.setEditable(true, false);
    editor?.commands.focus();
  }
  function applyPanel() {
    if (!editor || !panel || panel === "product" || busy) return;
    try {
      const safeUrl = safeLink(url);
      if (!safeUrl) {
        setError("نشانی را وارد کنید.");
        return;
      }
      if (alt.length > 250 || caption.length > 500) {
        setError("متن جایگزین حداکثر ۲۵۰ و زیرنویس حداکثر ۵۰۰ نویسه است.");
        return;
      }
      const chain = editor.chain().command(({ tr }) => {
        if (selection.current)
          tr.setSelection(selection.current.resolve(tr.doc));
        return true;
      });
      let applied: boolean;
      if (panel === "image") {
        const attrs = { src: safeUrl, alt, title: caption };
        applied = editingImage
          ? chain.updateAttributes("image", attrs).run()
          : chain.setImage(attrs).run();
      } else if (insertLinkText) {
        applied = chain
          .insertContent({
            type: "text",
            text: linkText.trim() || safeUrl,
            marks: [{ type: "link", attrs: { href: safeUrl } }],
          })
          .command(({ tr }) => {
            tr.removeStoredMark(editor.schema.marks.link);
            return true;
          })
          .run();
      } else {
        applied = chain
          .extendMarkRange("link")
          .setLink({ href: safeUrl })
          .run();
      }
      if (!applied) {
        setError(
          "در این بخش امکان درج وجود ندارد؛ جای دیگری از متن را انتخاب کنید.",
        );
        return;
      }
      closePanel();
    } catch (e) {
      setError(e instanceof Error ? e.message : "نشانی معتبر نیست.");
    }
  }
  function insertProduct(product: BlogProduct) {
    if (!editor || busy) return;
    const applied = editor
      .chain()
      .command(({ tr }) => {
        if (selection.current)
          tr.setSelection(selection.current.resolve(tr.doc));
        return true;
      })
      .insertContent({ type: "productCard", attrs: { productId: product.id } })
      .run();
    if (applied) closePanel();
    else
      setError(
        "در این بخش امکان درج کارت نیست؛ جای دیگری از متن را انتخاب کنید.",
      );
  }
  const disabled = busy || Boolean(panel);
  const controls = [
    {
      label: "متن",
      active: state.paragraph,
      run: () => editor.chain().focus().setParagraph().run(),
    },
    {
      label: "عنوان ۲",
      active: state.h2,
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "عنوان ۳",
      active: state.h3,
      run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: "عنوان ۴",
      active: state.h4,
      run: () => editor.chain().focus().toggleHeading({ level: 4 }).run(),
    },
    {
      label: "درشت",
      active: state.bold,
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "مورب",
      active: state.italic,
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "زیرخط",
      active: state.underline,
      run: () => editor.chain().focus().toggleUnderline().run(),
    },
    {
      label: "فهرست",
      active: state.bulletList,
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "شماره‌دار",
      active: state.orderedList,
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "نقل‌قول",
      active: state.blockquote,
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "جدول",
      active: state.table,
      run: () =>
        editor
          .chain()
          .focus()
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run(),
    },
  ];
  const tableControls = [
    {
      label: "افزودن سطر",
      run: () => editor.chain().focus().addRowAfter().run(),
    },
    {
      label: "افزودن ستون",
      run: () => editor.chain().focus().addColumnAfter().run(),
    },
    { label: "حذف سطر", run: () => editor.chain().focus().deleteRow().run() },
    {
      label: "حذف ستون",
      run: () => editor.chain().focus().deleteColumn().run(),
    },
    {
      label: "حذف جدول",
      run: () => editor.chain().focus().deleteTable().run(),
    },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div
        className="flex flex-wrap gap-1 border-b border-border bg-muted/30 p-3"
        role="toolbar"
        aria-label="قالب‌بندی مقاله"
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) e.preventDefault();
        }}
      >
        {controls.map((c) => (
          <button
            type="button"
            key={c.label}
            disabled={disabled}
            aria-pressed={c.active}
            onClick={c.run}
            className={`rounded-lg px-3 py-2 text-xs ${c.active ? "bg-primary text-white" : "hover:bg-muted"}`}
          >
            {c.label}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled || !state.undo}
          onClick={() => editor.chain().focus().undo().run()}
          className="rounded-lg px-3 py-2 text-xs"
        >
          واگرد
        </button>
        <button
          type="button"
          disabled={disabled || !state.redo}
          onClick={() => editor.chain().focus().redo().run()}
          className="rounded-lg px-3 py-2 text-xs"
        >
          بازانجام
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => openPanel("image")}
          className="rounded-lg px-3 py-2 text-xs"
        >
          {state.image ? "ویرایش تصویر" : "تصویر"}
        </button>
        {state.image && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => editor.chain().focus().deleteSelection().run()}
            className="rounded-lg px-3 py-2 text-xs text-destructive"
          >
            حذف تصویر از متن
          </button>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={() => openPanel("link")}
          className="rounded-lg px-3 py-2 text-xs"
        >
          پیوند / محصول
        </button>
        {state.link && (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              editor.chain().focus().extendMarkRange("link").unsetLink().run()
            }
            className="rounded-lg px-3 py-2 text-xs"
          >
            حذف پیوند
          </button>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={() => openPanel("product")}
          className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-bold text-primary"
        >
          {state.product ? "تغییر محصول" : "کارت محصول"}
        </button>
        {state.product && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => editor.chain().focus().deleteSelection().run()}
            className="rounded-lg px-3 py-2 text-xs text-destructive"
          >
            حذف کارت محصول
          </button>
        )}
        {state.table &&
          tableControls.map((c) => (
            <button
              type="button"
              disabled={disabled}
              key={c.label}
              onClick={c.run}
              className="rounded-lg px-3 py-2 text-xs"
            >
              {c.label}
            </button>
          ))}
      </div>
      {panel === "product" && (
        <div
          role="group"
          aria-label="انتخاب محصول"
          className="space-y-3 border-b border-border bg-muted/20 p-5"
        >
          <ProductPicker
            onSelect={insertProduct}
            onClose={closePanel}
            disabled={busy}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
      {panel && panel !== "product" && (
        <div
          role="group"
          aria-label={panel === "image" ? "تنظیمات تصویر" : "تنظیمات پیوند"}
          className="space-y-3 border-b border-border bg-muted/20 p-5"
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (
              e.key === "Enter" &&
              (e.target as HTMLElement).tagName === "INPUT"
            ) {
              e.preventDefault();
              applyPanel();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              closePanel();
            }
          }}
        >
          {panel === "image" ? (
            <>
              <MediaUpload
                name="inlineImage"
                hint="حداکثر ۱۰ مگابایت · تصویر داخل مقاله"
                value={url}
                onChange={(next) => {
                  setUrl(next);
                  setError("");
                }}
              />
              <label className="block text-xs">
                متن جایگزین تصویر
                <input
                  value={alt}
                  onChange={(e) => setAlt(e.target.value)}
                  maxLength={250}
                />
              </label>
              <label className="block text-xs">
                زیرنویس تصویر
                <input
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={500}
                />
              </label>
            </>
          ) : (
            <>
              <label className="block text-xs">
                نشانی پیوند یا صفحه محصول
                <input
                  dir="ltr"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setError("");
                  }}
                  placeholder="/product/…"
                  maxLength={2000}
                />
              </label>
              {insertLinkText && (
                <label className="block text-xs">
                  متن پیوند (اختیاری)
                  <input
                    value={linkText}
                    onChange={(e) => setLinkText(e.target.value)}
                    maxLength={1000}
                    placeholder="در صورت خالی بودن، نشانی نمایش داده می‌شود"
                  />
                </label>
              )}
            </>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || !url.trim()}
              onClick={applyPanel}
              className="admin-button"
            >
              {panel === "image" && editingImage
                ? "اعمال تغییرات تصویر"
                : "درج"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={closePanel}
              className="admin-secondary"
            >
              بستن
            </button>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
      <div className="blog-prose min-w-0 overflow-x-auto">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
