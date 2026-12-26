export type RoleName =
  | "student"
  | "porter"
  | "manager"
  | "owner"
  | "laundry_staff"
  | "super_admin";

export type PermissionKey =
  | "profile.own"
  | "students.view_basic"
  | "students.manage"
  | "documents.verify"
  | "documents.view"
  | "bookings.create_own"
  | "bookings.view_own"
  | "bookings.view_all"
  | "bookings.review"
  | "rooms.view_availability"
  | "rooms.view_all"
  | "rooms.manage"
  | "fees.view"
  | "fees.manage"
  | "allocations.view_own"
  | "allocations.view_all"
  | "allocations.manage"
  | "checkin.manage"
  | "invoices.view_own"
  | "invoices.view_all"
  | "invoices.manage"
  | "invoices.laundry_lines"
  | "payments.create_own"
  | "payments.view_own"
  | "payments.view_all"
  | "payments.approve"
  | "receipts.view_own"
  | "receipts.view_all"
  | "refunds.request"
  | "refunds.approve"
  | "expenses.record"
  | "expenses.approve"
  | "laundry.create_own"
  | "laundry.view_own"
  | "laundry.process"
  | "maintenance.create"
  | "maintenance.manage"
  | "operations.inspections"
  | "operations.visitors"
  | "operations.incidents"
  | "reports.ops"
  | "reports.finance"
  | "reports.owner"
  | "privacy.own"
  | "privacy.manage"
  | "admin.users"
  | "admin.settings"
  | "audit.view";

const ROLE_PERMISSIONS: Record<RoleName, ReadonlySet<PermissionKey>> = {
  student: new Set<PermissionKey>([
    "profile.own",
    "bookings.create_own",
    "bookings.view_own",
    "rooms.view_availability",
    "fees.view",
    "allocations.view_own",
    "invoices.view_own",
    "payments.create_own",
    "payments.view_own",
    "receipts.view_own",
    "laundry.create_own",
    "laundry.view_own",
    "maintenance.create",
    "privacy.own",
  ]),
  porter: new Set<PermissionKey>([
    "profile.own",
    "students.view_basic",
    "bookings.view_all",
    "rooms.view_availability",
    "rooms.view_all",
    "allocations.view_all",
    "checkin.manage",
    "maintenance.create",
    "operations.inspections",
    "operations.visitors",
    "operations.incidents",
    "reports.ops",
    "privacy.own",
  ]),
  manager: new Set<PermissionKey>([
    "profile.own",
    "students.view_basic",
    "students.manage",
    "documents.verify",
    "documents.view",
    "bookings.view_all",
    "bookings.review",
    "rooms.view_availability",
    "rooms.view_all",
    "rooms.manage",
    "fees.view",
    "allocations.view_all",
    "allocations.manage",
    "checkin.manage",
    "invoices.view_all",
    "invoices.manage",
    "payments.view_all",
    "payments.approve",
    "receipts.view_all",
    "refunds.request",
    "expenses.record",
    "laundry.process",
    "maintenance.create",
    "maintenance.manage",
    "operations.inspections",
    "operations.visitors",
    "operations.incidents",
    "reports.ops",
    "reports.finance",
    "privacy.own",
    "privacy.manage",
    "audit.view",
  ]),
  owner: new Set<PermissionKey>([
    "profile.own",
    "students.view_basic",
    "bookings.view_all",
    "rooms.view_availability",
    "rooms.view_all",
    "fees.view",
    "fees.manage",
    "allocations.view_all",
    "invoices.view_all",
    "payments.view_all",
    "receipts.view_all",
    "refunds.approve",
    "expenses.approve",
    "reports.ops",
    "reports.finance",
    "reports.owner",
    "privacy.own",
    "audit.view",
  ]),
  laundry_staff: new Set<PermissionKey>([
    "profile.own",
    "invoices.laundry_lines",
    "laundry.process",
    "privacy.own",
  ]),
  super_admin: new Set<PermissionKey>([
    "profile.own",
    "students.view_basic",
    "bookings.view_all",
    "rooms.view_availability",
    "rooms.view_all",
    "rooms.manage",
    "fees.view",
    "allocations.view_all",
    "invoices.view_all",
    "payments.view_all",
    "receipts.view_all",
    "privacy.own",
    "privacy.manage",
    "admin.users",
    "admin.settings",
    "audit.view",
  ]),
};

export function hasPermission(role: RoleName, permission: PermissionKey): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function getPermissionsForRole(role: RoleName): PermissionKey[] {
  return Array.from(ROLE_PERMISSIONS[role] ?? []);
}

export function getRoleHomePath(role: RoleName): string {
  switch (role) {
    case "student":
      return "/student";
    case "porter":
      return "/porter";
    case "manager":
      return "/manager";
    case "owner":
      return "/owner";
    case "laundry_staff":
      return "/laundry";
    case "super_admin":
      return "/admin";
  }
}

export const ALL_ROLES: RoleName[] = [
  "student",
  "porter",
  "manager",
  "owner",
  "laundry_staff",
  "super_admin",
];
