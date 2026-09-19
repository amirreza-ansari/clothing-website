import type { BlogNode, BlogPost, BlogSettings } from "@/types/blog";
import type { ArticleContent } from "@/types/site-content";
import { AdminInputError, safeLink, slugField } from "@/lib/admin-validation";
export const defaultBlogSettings: BlogSettings = {
  title: "وبلاگ",
  eyebrow: "دنیای فناوری، به زبان ساده",
  browseLabel: "از خواندن تا انتخاب",
  browseUrl: "/products",
  description:
    "از انتخاب اولین لپ‌تاپ تا کشف دنیای فناوری؛ بخوانید، مقایسه کنید و آگاهانه انتخاب کنید.",
  latestTitle: "جدیدترین مقالات",
  featuredTitle: "پیشنهاد سردبیر",
  popularTitle: "پربحث‌ترین‌ها",
  socialTitle: "همراه ما باشید",
  relatedTitle: "بیشتر بخوانید",
  latestVisible: true,
  featuredVisible: true,
  popularVisible: true,
  socialVisible: true,
  pageSize: 12,
  featuredLimit: 6,
  sidebarLimit: 4,
  relatedLimit: 3,
  featuredIds: [],
  sidebarOrder: ["popular", "social"],
  socials: [],
};
export function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
export function plainText(node: BlogNode): string {
  return node.text ?? (node.content ?? []).map(plainText).join(" ");
}
export const MAX_BLOG_PRODUCTS = 30;
export function blogProductIds(body: BlogNode): string[] {
  const ids = new Set<string>();
  function visit(node: BlogNode) {
    if (
      node.type === "productCard" &&
      typeof node.attrs?.productId === "string" &&
      /^[a-f\d]{24}$/i.test(node.attrs.productId)
    )
      ids.add(node.attrs.productId.toLowerCase());
    node.content?.forEach(visit);
  }
  visit(body);
  return [...ids].slice(0, MAX_BLOG_PRODUCTS);
}
export function readingTime(body: BlogNode) {
  return Math.max(
    1,
    Math.ceil(plainText(body).split(/\s+/).filter(Boolean).length / 200),
  );
}
export function publicPost(
  post: Pick<BlogPost, "status" | "publishAt">,
  now = new Date(),
) {
  return (
    ["published", "scheduled"].includes(post.status) &&
    !!post.publishAt &&
    new Date(post.publishAt).getTime() <= now.getTime()
  );
}
export function publicationMessage(
  post: Pick<BlogPost, "status" | "publishAt">,
  now = new Date(),
) {
  if (post.status === "draft")
    return "پیش‌نویس است و در وبلاگ نمایش داده نمی‌شود. برای نمایش عمومی، «انتشار اکنون» را بزنید.";
  if (post.status === "trash")
    return "در زباله‌دان است و در وبلاگ نمایش داده نمی‌شود.";
  if (publicPost(post, now))
    return "منتشر شده و برای بازدیدکنندگان وبلاگ قابل مشاهده است.";
  if (post.publishAt && new Date(post.publishAt) > now)
    return `از ${new Intl.DateTimeFormat("fa-IR", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(post.publishAt))} به وقت تهران در وبلاگ نمایش داده می‌شود.`;
  return "زمان انتشار ثبت نشده است؛ برای نمایش در وبلاگ، «انتشار اکنون» را بزنید.";
}
export function dateLabel(value: string) {
  return value
    ? new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "long",
        timeZone: "Asia/Tehran",
      }).format(new Date(value))
    : "";
}
export function tehranInput(value: string) {
  if (!value) return "";
  const d = new Date(new Date(value).getTime() + 210 * 60000);
  return d.toISOString().slice(0, 16);
}
export function fromTehran(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))
    throw new AdminInputError("زمان انتشار معتبر نیست.");
  const d = new Date(`${value}:00+03:30`);
  if (!Number.isFinite(d.getTime()) || tehranInput(d.toISOString()) !== value)
    throw new AdminInputError("زمان انتشار معتبر نیست.");
  return d.toISOString();
}
export function field(value: unknown, max: number, required = false) {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (required && !value.trim())
  )
    throw new AdminInputError("مقدار واردشده خالی یا بیش از حد مجاز است.");
  return value.trim();
}
const nodeChildren: Record<string, string[]> = {
  doc: [
    "paragraph",
    "heading",
    "bulletList",
    "orderedList",
    "blockquote",
    "codeBlock",
    "horizontalRule",
    "image",
    "table",
    "productCard",
  ],
  paragraph: ["text", "hardBreak"],
  heading: ["text", "hardBreak"],
  codeBlock: ["text"],
  bulletList: ["listItem"],
  orderedList: ["listItem"],
  listItem: [
    "productCard",
    "paragraph",
    "heading",
    "bulletList",
    "orderedList",
    "blockquote",
    "codeBlock",
    "horizontalRule",
    "image",
    "table",
  ],
  blockquote: [
    "productCard",
    "paragraph",
    "heading",
    "bulletList",
    "orderedList",
    "blockquote",
    "codeBlock",
    "horizontalRule",
    "image",
    "table",
  ],
  table: ["tableRow"],
  tableRow: ["tableCell", "tableHeader"],
  tableCell: [
    "productCard",
    "paragraph",
    "heading",
    "bulletList",
    "orderedList",
    "blockquote",
    "codeBlock",
    "horizontalRule",
    "image",
    "table",
  ],
  tableHeader: [
    "productCard",
    "paragraph",
    "heading",
    "bulletList",
    "orderedList",
    "blockquote",
    "codeBlock",
    "horizontalRule",
    "image",
    "table",
  ],
  text: [],
  productCard: [],
  image: [],
  hardBreak: [],
  horizontalRule: [],
};
export function validateBody(raw: unknown): BlogNode {
  if (JSON.stringify(raw)?.length > 400000)
    throw new AdminInputError("متن مقاله بیش از حد بزرگ است.");
  let count = 0;
  let products = 0;
  function visit(value: unknown, depth: number): BlogNode {
    if (!value || typeof value !== "object" || depth > 15 || ++count > 6000)
      throw new AdminInputError("ساختار متن معتبر نیست.");
    const n = value as BlogNode;
    if (!Object.hasOwn(nodeChildren, n.type))
      throw new AdminInputError("نوع محتوای مقاله پشتیبانی نمی‌شود.");
    const out: BlogNode = { type: n.type };
    if (n.type === "productCard") {
      const productId = n.attrs?.productId;
      if (typeof productId !== "string" || !/^[a-f\d]{24}$/i.test(productId))
        throw new AdminInputError("محصول انتخاب‌شده معتبر نیست.");
      if (++products > MAX_BLOG_PRODUCTS)
        throw new AdminInputError("حداکثر ۳۰ کارت محصول در هر مقاله مجاز است.");
      // Store references only. Prices, links and availability come from the catalog.
      out.attrs = { productId: productId.toLowerCase() };
    }
    if (
      n.type === "text" &&
      (typeof n.text !== "string" || !n.text.length || n.text.length > 30000)
    )
      throw new AdminInputError("متن معتبر نیست.");
    // Preserve spaces between adjacent marked text nodes.
    if (n.type === "text") out.text = n.text;
    if (n.type === "heading") {
      const level = Number(n.attrs?.level);
      if (![2, 3, 4].includes(level))
        throw new AdminInputError("سطح عنوان معتبر نیست.");
      out.attrs = { level };
    }
    if (n.type === "image") {
      const src = safeLink(field(n.attrs?.src, 2000, true));
      out.attrs = {
        src,
        alt: field(n.attrs?.alt ?? "", 250),
        title: field(n.attrs?.title ?? "", 500),
      };
    }
    if (n.type === "orderedList")
      out.attrs = {
        start: Math.max(1, Math.min(1000, Number(n.attrs?.start) || 1)),
      };
    if (n.type === "tableCell" || n.type === "tableHeader")
      out.attrs = {
        colspan: Math.max(1, Math.min(20, Number(n.attrs?.colspan) || 1)),
        rowspan: Math.max(1, Math.min(100, Number(n.attrs?.rowspan) || 1)),
      };
    if (n.marks) {
      if (n.type !== "text" || !Array.isArray(n.marks) || n.marks.length > 8)
        throw new AdminInputError("قالب متن معتبر نیست.");
      out.marks = n.marks.map((m) => {
        if (
          !["bold", "italic", "strike", "underline", "code", "link"].includes(
            m.type,
          )
        )
          throw new AdminInputError("قالب متن پشتیبانی نمی‌شود.");
        return m.type === "link"
          ? {
              type: "link",
              attrs: { href: safeLink(field(m.attrs?.href, 2000, true)) },
            }
          : { type: m.type };
      });
    }
    if (n.content) {
      if (!Array.isArray(n.content))
        throw new AdminInputError("ساختار متن معتبر نیست.");
      out.content = n.content.map((child) => {
        if (!nodeChildren[n.type].includes(child?.type))
          throw new AdminInputError("چیدمان متن معتبر نیست.");
        return visit(child, depth + 1);
      });
    }
    return out;
  }
  const body = visit(raw, 0);
  if (body.type !== "doc") throw new AdminInputError("مقاله معتبر نیست.");
  return body;
}
export function legacyPost(
  article: ArticleContent,
  index: number,
  timestamp: string,
): BlogPost {
  return {
    id: `legacy-${article.slug}`,
    slug: article.slug,
    slugs: [article.slug],
    title: article.title,
    summary: article.summary,
    body: {
      type: "doc",
      content: article.sections.flatMap((s) => [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: s.title }],
        },
        { type: "paragraph", content: [{ type: "text", text: s.text }] },
      ]),
    },
    cover: [
      "/images/hero/laptop-2026.png",
      "/images/hero/gaming-laptop1.png",
      "/images/promo/accessories.png",
    ][index % 3],
    coverAlt: article.title,
    author: "تحریریه لامرد لپ‌تاپ",
    authorBio: "",
    categoryId: "",
    tags: [],
    status: article.published ? "published" : "draft",
    publishAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
    seoTitle: "",
    seoDescription: "",
    commentsEnabled: true,
    commentCount: 0,
  };
}
export function validatePost(
  raw: Record<string, unknown>,
  previous?: Pick<BlogPost, "publishAt" | "status">,
  now = new Date(),
) {
  function postField(
    value: unknown,
    label: string,
    max: number,
    required = false,
  ) {
    if (typeof value !== "string" || (required && !value.trim()))
      throw new AdminInputError(`${label} را وارد کنید.`);
    if (value.length > max)
      throw new AdminInputError(
        `${label} باید حداکثر ${max.toLocaleString("fa-IR")} نویسه باشد.`,
      );
    return value.trim();
  }
  const body = validateBody(raw.body);
  let status = String(raw.status);
  if (!["draft", "published", "scheduled", "trash"].includes(status))
    throw new AdminInputError("وضعیت انتشار معتبر نیست.");
  const unchangedTime =
    Boolean(previous?.publishAt) &&
    raw.publishAt === tehranInput(previous!.publishAt);
  const publishAt = unchangedTime
    ? previous!.publishAt
    : raw.publishAt
      ? fromTehran(String(raw.publishAt))
      : status === "published"
        ? now.toISOString()
        : "";
  // An editor opened before the release must still save after it becomes public.
  if (
    status === "scheduled" &&
    previous?.status === "scheduled" &&
    unchangedTime &&
    new Date(publishAt) <= now
  )
    status = "published";
  if (status === "published" && publishAt && new Date(publishAt) > now)
    throw new AdminInputError(
      "برای زمان آینده، وضعیت انتشار زمان‌بندی‌شده را انتخاب کنید.",
    );
  if (status === "scheduled" && (!publishAt || new Date(publishAt) <= now))
    throw new AdminInputError("زمان انتشار باید در آینده باشد.");
  if (["scheduled", "published"].includes(status) && !plainText(body).trim())
    throw new AdminInputError("برای انتشار، متن مقاله را بنویسید.");
  if (!Array.isArray(raw.tags) || raw.tags.length > 20)
    throw new AdminInputError("حداکثر ۲۰ برچسب مجاز است.");
  return {
    title: postField(raw.title, "عنوان مقاله", 180, true),
    slug: slugField(raw.slug),
    summary: postField(raw.summary, "خلاصه مقاله", 1000, status !== "draft"),
    body,
    searchText: normalizeSearch(
      `${raw.title} ${raw.summary} ${plainText(body)} ${raw.tags.join(" ")}`,
    ),
    cover: safeLink(field(raw.cover ?? "", 2000)),
    coverAlt: field(raw.coverAlt ?? "", 250),
    author: postField(raw.author, "نام نویسنده", 120, true),
    authorBio: field(raw.authorBio ?? "", 1000),
    categoryId: field(raw.categoryId ?? "", 100),
    tags: [...new Set(raw.tags.map((t) => field(t, 60, true)))],
    status,
    publishAt: publishAt ? new Date(publishAt) : null,
    seoTitle: field(raw.seoTitle ?? "", 180),
    seoDescription: field(raw.seoDescription ?? "", 350),
    commentsEnabled: raw.commentsEnabled === true,
  };
}
export function validateSettings(raw: BlogSettings): BlogSettings {
  const result = { ...defaultBlogSettings };
  for (const key of [
    "title",
    "eyebrow",
    "browseLabel",
    "description",
    "latestTitle",
    "featuredTitle",
    "popularTitle",
    "socialTitle",
    "relatedTitle",
  ] as const)
    result[key] = field(raw[key], key === "description" ? 1000 : 120, true);
  for (const key of [
    "latestVisible",
    "featuredVisible",
    "popularVisible",
    "socialVisible",
  ] as const)
    result[key] = raw[key] === true;
  for (const key of [
    "pageSize",
    "featuredLimit",
    "sidebarLimit",
    "relatedLimit",
  ] as const) {
    const n = Number(raw[key]);
    const max = key === "featuredLimit" ? 6 : key === "pageSize" ? 48 : 12;
    if (!Number.isInteger(n) || n < 1 || n > max)
      throw new AdminInputError("تعداد نمایش معتبر نیست.");
    result[key] = n;
  }
  if (!Array.isArray(raw.featuredIds) || raw.featuredIds.length > 6)
    throw new AdminInputError("حداکثر شش مقاله ویژه انتخاب کنید.");
  result.featuredIds = [
    ...new Set(
      raw.featuredIds.filter(Boolean).map((id) => field(id, 100, true)),
    ),
  ];
  if (
    !Array.isArray(raw.sidebarOrder) ||
    raw.sidebarOrder.length !== 2 ||
    new Set(raw.sidebarOrder).size !== 2 ||
    raw.sidebarOrder.some((v) => !["popular", "social"].includes(v))
  )
    throw new AdminInputError("ترتیب ستون کناری معتبر نیست.");
  result.sidebarOrder = raw.sidebarOrder;
  if (!Array.isArray(raw.socials) || raw.socials.length > 8)
    throw new AdminInputError("حداکثر هشت پیوند مجاز است.");
  result.browseUrl = safeLink(field(raw.browseUrl, 2000, true));
  result.socials = raw.socials.map((s) => ({
    label: field(s.label, 60, true),
    url: safeLink(field(s.url, 2000, true)),
  }));
  return result;
}
