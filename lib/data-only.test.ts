import { describe, expect, it } from "bun:test"

import { levelOf } from "@/components/roles/module-access-editor"
import { can, canPickWithPermissions, canReadDataWithPermissions, canViewModule } from "@/lib/permissions"

const off = { canView: false, canCreate: false, canEdit: false, canDelete: false, canExport: false }
const dataOnly = { ...off, canAccessData: true, canExport: true }

describe("data-only access", () => {
  it("reads data but has no page, and never exports", () => {
    const perms = { CUSTOMER: dataOnly }
    expect(canReadDataWithPermissions(perms, "CUSTOMER")).toBe(true)
    expect(canPickWithPermissions(perms, "CUSTOMER")).toBe(true)
    expect(canViewModule(perms, "CUSTOMER")).toBe(false)
    expect(can(perms, "CUSTOMER", "export")).toBe(false)
  })

  it("is implied by the page", () => {
    expect(canReadDataWithPermissions({ CUSTOMER: { ...off, canView: true } }, "CUSTOMER")).toBe(true)
    expect(canReadDataWithPermissions({ CUSTOMER: off }, "CUSTOMER")).toBe(false)
  })
})

describe("role editor levels", () => {
  it("recognises Data only and keeps the page levels unchanged", () => {
    expect(levelOf({ ...off, canAccessData: true })).toBe("data")
    expect(levelOf({ ...off, canAccessData: false })).toBe("none")
    expect(levelOf({ ...off, canView: true, canAccessData: true })).toBe("view")
    expect(levelOf({ canView: true, canCreate: true, canEdit: true, canDelete: true, canAccessData: false })).toBe("full")
  })
})
