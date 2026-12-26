import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { AppShell } from "@/components/shell/app-shell";
import { InteractiveFloorMap } from "@/components/floor-map/interactive-floor-map";

export default async function FloorMapPage() {
  const session = await getServerSession();
  if (!session || session.role === "student" || session.role === "laundry_staff") {
    redirect("/login");
  }

  return (
    <AppShell role={session.role} userName={session.name}>
      <InteractiveFloorMap role={session.role} />
    </AppShell>
  );
}
