export type AdminNotificationType = "purchase" | "message";

export interface AdminNotificationDTO {
  id: string;
  type: AdminNotificationType;
  title: string;
  body: string;
  href: string;
  createdAt: string;
}
