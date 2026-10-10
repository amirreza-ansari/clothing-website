export const SUPPORT_CATEGORIES = ["order", "payment", "product", "technical", "other"] as const;
export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];
export const SUPPORT_PRIORITIES = ["low", "normal", "high"] as const;
export type SupportPriority = (typeof SUPPORT_PRIORITIES)[number];
export type SupportStatus = "open" | "pending" | "closed";

export interface SupportAttachmentDTO {
  key: string;
  url: string;
  name: string;
  contentType: string;
  size: number;
}

export interface SupportMessageDTO {
  id: string;
  threadId: string;
  senderType: "user" | "admin";
  senderLabel: string;
  body: string;
  attachments: SupportAttachmentDTO[];
  orderId: string | null;
  createdAt: string;
}

export interface SupportThreadDTO {
  id: string;
  userId: string;
  customerName: string;
  customerMobile: string;
  subject: string;
  category: SupportCategory;
  priority: SupportPriority;
  status: SupportStatus;
  orderId: string | null;
  lastMessageAt: string;
  lastMessagePreview: string;
  unreadForAdmin: number;
  unreadForUser: number;
  createdAt: string;
}

export interface SupportOrderOption {
  id: string;
  label: string;
  totalAmount: number;
  createdAt: string;
  items: string[];
}
