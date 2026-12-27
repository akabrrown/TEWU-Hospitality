import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { getRoleHomePath } from "@/lib/auth/permissions";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session) redirect("/login");
  if (session.role !== "owner" && session.role !== "super_admin") {
    redirect(getRoleHomePath(session.role));
  }
  return children;
}
