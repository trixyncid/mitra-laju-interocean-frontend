import type { User } from "@/app/dashboard/users/columns"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import { formatRoleLabel } from "@/lib/permissions"
import type { PivotField } from "@/lib/pivot"

export const USER_PIVOT_FIELDS: PivotField<User>[] = [
  { key: "role", label: "Role", kind: "dimension", get: (r) => r.roleRef?.name ?? formatRoleLabel(r.role) },
  { key: "status", label: "Status", kind: "dimension", get: (r) => (r.isActive === false ? "Inactive" : "Active") },
  { key: "domain", label: "Email domain", kind: "dimension", get: (r) => r.email.split("@")[1]?.toLowerCase() },
  { key: "created", label: "Created", kind: "date", get: (r) => r.createdAt },
  { key: "updated", label: "Updated", kind: "date", get: (r) => r.updatedAt },
  { key: "users", label: "Users", kind: "measure", get: () => 1 },
]

export const USER_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Users by role and status",
    config: { rows: ["role"], columns: ["status"], values: [{ field: "users", agg: "sum" }] },
  },
  {
    name: "New users by month",
    config: { rows: ["created"], dateGrain: { created: "month" }, columns: ["role"], values: [{ field: "users", agg: "sum" }] },
  },
]
