import { headers } from "next/headers";
import { areDemoAccountsEnabled } from "@/lib/runtime/env";
import { LoginClient } from "@/components/auth/login-client";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const hdrs = await headers();
  const host = hdrs.get("host");
  return <LoginClient showDemoAccounts={areDemoAccountsEnabled(host)} />;
}
