import { describe, expect, it } from "vitest";
import { hasPermission } from "@/lib/auth/permissions";
import { hashPassword, verifyPassword, signSessionToken, verifySessionToken } from "@/lib/auth/session";

describe("RBAC Permission Matrix & Session Security", () => {
  it("enforces BR-06: Porter sees all rooms/allocations but ZERO finance permissions", () => {
    expect(hasPermission("porter", "rooms.view_all")).toBe(true);
    expect(hasPermission("porter", "allocations.view_all")).toBe(true);
    expect(hasPermission("porter", "operations.visitors")).toBe(true);
    expect(hasPermission("porter", "payments.view_all")).toBe(false);
    expect(hasPermission("porter", "payments.approve")).toBe(false);
    expect(hasPermission("porter", "invoices.view_all")).toBe(false);
    expect(hasPermission("porter", "fees.manage")).toBe(false);
  });

  it("prevents super_admin from approving payments directly (separation of duties)", () => {
    expect(hasPermission("super_admin", "admin.users")).toBe(true);
    expect(hasPermission("super_admin", "payments.approve")).toBe(false);
  });

  it("restricts wash-floor laundry processing strictly to laundry_staff (not manager)", () => {
    expect(hasPermission("laundry_staff", "laundry.process")).toBe(true);
    expect(hasPermission("manager", "laundry.process")).toBe(false);
  });

  it("hashes passwords with scrypt and signs/verifies tamper-proof session tokens", () => {
    const hash = hashPassword("SecretPass#2026");
    expect(verifyPassword("SecretPass#2026", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);

    const token = signSessionToken({
      userId: "usr-manager-1",
      role: "manager",
      name: "Abena Mensah",
      email: "manager@tewuhospitality.gh",
    });
    const decoded = verifySessionToken(token);
    expect(decoded?.role).toBe("manager");

    // Tampered token must be rejected
    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(verifySessionToken(tampered)).toBeNull();
  });
});
