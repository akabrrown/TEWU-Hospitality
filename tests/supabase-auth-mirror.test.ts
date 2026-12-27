import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mirrorSupabaseAuthUser } from "@/lib/db/supabase-auth";

const ORIGINAL_ENV = { ...process.env };

function restoreEnv() {
  vi.unstubAllEnvs();
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL_ENV);
}

function okResponse() {
  return new Response(JSON.stringify({ id: "user-1" }), { status: 200 });
}

function conflictResponse() {
  return new Response(JSON.stringify({ msg: "User already registered" }), { status: 422 });
}

describe("Supabase Auth mirror", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://lehhefyyqpwubamolzbr.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
    process.env.DATABASE_URL =
      "postgresql://postgres.lehhefyyqpwubamolzbr@aws-0-eu-west-2.pooler.supabase.com:5432/postgres";
  });

  afterEach(() => {
    restoreEnv();
    vi.unstubAllGlobals();
  });

  it("creates an Auth user with the same UUID and E.164 Ghana phone", async () => {
    fetchMock.mockResolvedValueOnce(okResponse());
    await mirrorSupabaseAuthUser({
      id: "83bfb6cb-eea9-4202-ae8f-5087e8a891aa",
      email: "Student@UG.edu.gh",
      phone: "0241234567",
      password: "StrongPassword123",
      name: "Ama Asante",
      role: "student",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://lehhefyyqpwubamolzbr.supabase.co/auth/v1/admin/users");
    expect(opts.method).toBe("POST");
    const body = JSON.parse(String(opts.body)) as Record<string, unknown>;
    expect(body.id).toBe("83bfb6cb-eea9-4202-ae8f-5087e8a891aa");
    expect(body.email).toBe("student@ug.edu.gh");
    expect(body.phone).toBe("+233241234567");
    expect(body.email_confirm).toBe(true);
    expect(body.password).toBe("StrongPassword123");
  });

  it("updates password without id when Auth user already exists", async () => {
    fetchMock.mockResolvedValueOnce(conflictResponse()).mockResolvedValueOnce(okResponse());
    await mirrorSupabaseAuthUser({
      id: "83bfb6cb-eea9-4202-ae8f-5087e8a891aa",
      email: "student@ug.edu.gh",
      password: "NewStrongPassword123",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [url, opts] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe("https://lehhefyyqpwubamolzbr.supabase.co/auth/v1/admin/users/83bfb6cb-eea9-4202-ae8f-5087e8a891aa");
    expect(opts.method).toBe("PUT");
    const body = JSON.parse(String(opts.body)) as Record<string, unknown>;
    expect(body.id).toBeUndefined();
    expect(body.password).toBe("NewStrongPassword123");
  });

  it("never overwrites an existing Auth password when backfilling without plaintext", async () => {
    fetchMock.mockResolvedValueOnce(conflictResponse());
    await mirrorSupabaseAuthUser({
      id: "83bfb6cb-eea9-4202-ae8f-5087e8a891aa",
      email: "student@ug.edu.gh",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("skips mirroring when NEXT_PUBLIC_SUPABASE_URL and DATABASE_URL differ", async () => {
    process.env.DATABASE_URL =
      "postgresql://postgres.otherprojectref@aws-0-eu-west-2.pooler.supabase.com:5432/postgres";
    await mirrorSupabaseAuthUser({
      id: "83bfb6cb-eea9-4202-ae8f-5087e8a891aa",
      email: "student@ug.edu.gh",
      password: "StrongPassword123",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
