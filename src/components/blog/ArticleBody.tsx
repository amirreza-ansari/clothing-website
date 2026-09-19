import { Fragment, type ReactNode } from "react";
import type { BlogNode } from "@/types/blog";
import BlogImage from "./BlogImage";
import { blogProductIds, plainText } from "@/lib/blog/content";
import { findBlogProducts } from "@/lib/blog/products";
import BlogProductCard from "./BlogProductCard";
export function headings(body: BlogNode) {
  const result: { id: string; text: string }[] = [];
  function visit(node: BlogNode, path: string) {
    if (node.type === "heading")
      result.push({ id: `section-${path}`, text: plainText(node) });
    node.content?.forEach((child, i) => visit(child, `${path}-${i}`));
  }
  body.content?.forEach((node, i) => visit(node, String(i)));
  return result;
}
export default async function ArticleBody({ body }: { body: BlogNode }) {
  const products = new Map(
    (await findBlogProducts(blogProductIds(body))).map((product) => [
      product.id,
      product,
    ]),
  );
  function render(n: BlogNode, key: string): ReactNode {
    const children = n.content?.map((c, i) => render(c, `${key}-${i}`));
    if (n.type === "text") {
      let text: ReactNode = n.text;
      for (const mark of n.marks ?? []) {
        if (mark.type === "bold") text = <strong>{text}</strong>;
        if (mark.type === "italic") text = <em>{text}</em>;
        if (mark.type === "underline") text = <u>{text}</u>;
        if (mark.type === "strike") text = <s>{text}</s>;
        if (mark.type === "code") text = <code>{text}</code>;
        if (mark.type === "link")
          text = (
            <a href={String(mark.attrs?.href)} rel="noopener noreferrer">
              {text}
            </a>
          );
      }
      return <Fragment key={key}>{text}</Fragment>;
    }
    switch (n.type) {
      case "productCard":
        return (
          <BlogProductCard
            key={key}
            product={products.get(String(n.attrs?.productId)) ?? null}
          />
        );
      case "paragraph":
        return <p key={key}>{children}</p>;
      case "heading": {
        const id = `section-${key}`;
        return Number(n.attrs?.level) === 3 ? (
          <h3 id={id} key={key}>
            {children}
          </h3>
        ) : Number(n.attrs?.level) === 4 ? (
          <h4 id={id} key={key}>
            {children}
          </h4>
        ) : (
          <h2 id={id} key={key}>
            {children}
          </h2>
        );
      }
      case "bulletList":
        return <ul key={key}>{children}</ul>;
      case "orderedList":
        return (
          <ol key={key} start={Number(n.attrs?.start) || 1}>
            {children}
          </ol>
        );
      case "listItem":
        return <li key={key}>{children}</li>;
      case "blockquote":
        return <blockquote key={key}>{children}</blockquote>;
      case "codeBlock":
        return (
          <pre key={key} dir="ltr">
            <code>{children}</code>
          </pre>
        );
      case "hardBreak":
        return <br key={key} />;
      case "horizontalRule":
        return <hr key={key} />;
      case "image":
        return (
          <figure key={key}>
            <BlogImage
              src={String(n.attrs?.src)}
              alt={String(n.attrs?.alt ?? "")}
              className="mx-auto max-h-[650px] rounded-2xl object-contain"
            />
            {Boolean(n.attrs?.title) && (
              <figcaption>{String(n.attrs?.title)}</figcaption>
            )}
          </figure>
        );
      case "table":
        return (
          <div className="overflow-x-auto" key={key}>
            <table>
              <tbody>{children}</tbody>
            </table>
          </div>
        );
      case "tableRow":
        return <tr key={key}>{children}</tr>;
      case "tableCell":
        return (
          <td
            key={key}
            colSpan={Number(n.attrs?.colspan) || 1}
            rowSpan={Number(n.attrs?.rowspan) || 1}
          >
            {children}
          </td>
        );
      case "tableHeader":
        return (
          <th
            key={key}
            colSpan={Number(n.attrs?.colspan) || 1}
            rowSpan={Number(n.attrs?.rowspan) || 1}
          >
            {children}
          </th>
        );
      default:
        return <Fragment key={key}>{children}</Fragment>;
    }
  }
  return (
    <div className="blog-prose">
      {body.content?.map((node, i) => render(node, String(i)))}
    </div>
  );
}
