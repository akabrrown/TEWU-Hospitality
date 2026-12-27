import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { StaffProfileClient } from "@/components/profile/staff-profile-client";

export default async function StaffProfilePage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role === "student") {
    redirect("/student/profile");
  }

  return <StaffProfileClient initialRole={session.role} initialName={session.name} />;
}
