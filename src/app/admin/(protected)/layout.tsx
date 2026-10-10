import { redirect } from "next/navigation";
import { isAdminRequest } from "@/lib/admin-auth";
import AdminShell from "@/components/admin/AdminShell";
import { listAdminNotifications } from "@/lib/admin-notifications";
export const dynamic = "force-dynamic";
export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAdminRequest())) redirect("/admin/login");
  return <AdminShell initialNotifications={await listAdminNotifications()}>{children}</AdminShell>;
}
