import type { BlogPost } from "@/types/blog";
import { absoluteUrl, STORE_NAME } from "@/lib/seo";
import { plainText } from "./content";

export function articleSeoTitle(title: string) {
  return `${title.replace(/\s*[|–—-]\s*لپ[\s‌]*ایران\s*$/, "").trim()} | ${STORE_NAME}`;
}

export function articleSchema(post: BlogPost) {
  const url = absoluteUrl(`/blog/${encodeURIComponent(post.slug)}`);
  const editorial = post.author === "تحریریه لپ ایران";
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    url,
    headline: post.title,
    description: post.summary,
    datePublished: post.publishAt || undefined,
    dateModified: post.updatedAt || undefined,
    ...(post.cover ? { image: absoluteUrl(post.cover) } : {}),
    author: editorial
      ? { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: STORE_NAME, url: absoluteUrl("/") }
      : { "@type": "Person", name: post.author },
    publisher: {
      "@type": "Organization", "@id": absoluteUrl("/#organization"), name: STORE_NAME,
      url: absoluteUrl("/"), logo: { "@type": "ImageObject", url: absoluteUrl("/images/website-icon.png") },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    inLanguage: "fa-IR",
    keywords: post.tags,
    wordCount: plainText(post.body).trim().split(/\s+/).filter(Boolean).length,
  };
}
