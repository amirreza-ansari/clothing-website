"use client";
import { useEffect, useState } from "react";
import {
  Node,
  mergeAttributes,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import type { BlogProduct } from "@/types/blog";
import BlogProductCard from "@/components/blog/BlogProductCard";

function ProductNodeView({ node, selected, editor, getPos }: NodeViewProps) {
  const productId = String(node.attrs.productId ?? "");
  const [result, setResult] = useState<{
    id: string;
    product: BlogProduct | null;
    error: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(
          `/api/admin/blog/products?id=${encodeURIComponent(productId)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted)
          setResult({
            id: productId,
            product: data.products[0] ?? null,
            error: false,
          });
      } catch {
        if (!controller.signal.aborted)
          setResult({ id: productId, product: null, error: true });
      }
    }
    void load();
    return () => controller.abort();
  }, [productId, attempt]);
  return (
    <NodeViewWrapper
      contentEditable={false}
      data-product-id={productId}
      data-drag-handle=""
      className={`rounded-2xl ${selected ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
      onMouseDown={(event: React.MouseEvent<HTMLElement>) => {
        if (
          !editor.isEditable ||
          (event.target as HTMLElement).closest("button")
        )
          return;
        const pos = getPos();
        if (pos !== undefined) {
          event.preventDefault();
          editor.chain().focus().setNodeSelection(pos).run();
        }
      }}
    >
      {!result || result.id !== productId ? (
        <div
          className="rounded-2xl border border-border p-5 text-sm text-muted-foreground"
          role="status"
        >
          در حال دریافت محصول…
        </div>
      ) : result.error ? (
        <div className="rounded-2xl border border-border p-5 text-sm">
          دریافت محصول انجام نشد.{" "}
          <button
            type="button"
            className="text-primary"
            onClick={() => setAttempt((n) => n + 1)}
          >
            تلاش دوباره
          </button>
        </div>
      ) : (
        <BlogProductCard product={result.product} interactive={false} />
      )}
    </NodeViewWrapper>
  );
}

export const ProductCardNode = Node.create({
  name: "productCard",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      productId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-product-id"),
        renderHTML: (attrs) => ({ "data-product-id": attrs.productId }),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="productCard"][data-product-id]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "productCard" }),
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ProductNodeView);
  },
});
