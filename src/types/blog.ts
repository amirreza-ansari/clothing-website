export type BlogNode = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: BlogNode[];
};
export type BlogStatus = "draft" | "published" | "scheduled" | "trash";
export interface BlogProduct {
  id: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  finalPrice: number;
  stock: number;
}
export interface BlogPost {
  id: string;
  slug: string;
  slugs: string[];
  title: string;
  summary: string;
  body: BlogNode;
  cover: string;
  coverAlt: string;
  author: string;
  authorBio: string;
  categoryId: string;
  tags: string[];
  status: BlogStatus;
  publishAt: string;
  createdAt: string;
  updatedAt: string;
  seoTitle: string;
  seoDescription: string;
  commentsEnabled: boolean;
  commentCount: number;
}
export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
}
export interface BlogComment {
  id: string;
  postId: string;
  name: string;
  text: string;
  reply: string;
  createdAt: string;
}
export interface BlogSettings {
  eyebrow: string;
  browseLabel: string;
  browseUrl: string;
  title: string;
  description: string;
  latestTitle: string;
  featuredTitle: string;
  popularTitle: string;
  socialTitle: string;
  relatedTitle: string;
  latestVisible: boolean;
  featuredVisible: boolean;
  popularVisible: boolean;
  socialVisible: boolean;
  pageSize: number;
  featuredLimit: number;
  sidebarLimit: number;
  relatedLimit: number;
  featuredIds: string[];
  sidebarOrder: ("popular" | "social")[];
  socials: { label: string; url: string }[];
}
