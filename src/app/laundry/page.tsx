import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { AppShell } from "@/components/shell/app-shell";
import { LaundryBoard } from "@/components/laundry/laundry-board";

export default async function LaundryPage() {
  const session = await getServerSession();
  if (
    !session ||
    (session.role !== "laundry_staff" &&
      session.role !== "manager" &&
      session.role !== "super_admin")
  ) {
    redirect("/login");
  }

  return (
    <AppShell role={session.role} userName={session.name}>
      <LaundryBoard role={session.role} />
    </AppShell>
  );
}
