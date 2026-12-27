import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { getRoleHomePath } from "@/lib/auth/permissions";

const ALLOWED = new Set(["manager", "super_admin", "owner"]);

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session) redirect("/login");
  if (!ALLOWED.has(session.role)) redirect(getRoleHomePath(session.role));
  return children;
}
