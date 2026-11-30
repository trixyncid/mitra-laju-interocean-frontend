import type { ColumnFilterField } from "@/components/column-filter/types"

/** Excel-style filters on the user table. */
export const USER_FILTER_FIELDS: Record<string, ColumnFilterField> = {
  role: { label: "Role", kind: "list" },
  status: { label: "Status", kind: "list" },
  createdAt: { label: "Created", kind: "date" },
  updatedAt: { label: "Updated", kind: "date" },
}

export const USER_SORT_LABELS: Record<string, string> = {
  name: "Name",
  email: "Email",
  role: "Role",
  createdAt: "Created",
  updatedAt: "Updated",
}
