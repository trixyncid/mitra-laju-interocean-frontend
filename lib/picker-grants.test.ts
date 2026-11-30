import { describe, expect, it } from "bun:test"

import { canPickWithPermissions, pickerSources } from "@/lib/permissions"

const edit = { canView: true, canCreate: true, canEdit: true, canDelete: false, canExport: false }
const view = { canView: true, canCreate: false, canEdit: false, canDelete: false, canExport: false }

describe("picker access", () => {
  it("lets sales editors pick customers without the Customers page", () => {
    const perms = { SALES: edit }
    expect(canPickWithPermissions(perms, "CUSTOMER")).toBe(true)
    expect(pickerSources(perms, "CUSTOMER")).toEqual(["SALES"])
  })

  it("does not grant pickers to read-only roles", () => {
    expect(canPickWithPermissions({ SALES: view }, "CUSTOMER")).toBe(false)
  })

  it("treats page access as picker access", () => {
    expect(canPickWithPermissions({ PORT: view }, "PORT")).toBe(true)
  })

  it("never grants admin modules", () => {
    expect(canPickWithPermissions({ SALES: edit, SHIPMENT: edit }, "USER")).toBe(false)
  })

  it("lets a role that writes a module read it back for its own forms", () => {
    const writeOnly = { canView: false, canCreate: true, canEdit: false, canDelete: false, canExport: false }
    expect(canPickWithPermissions({ COSTING: writeOnly }, "COSTING")).toBe(true)
  })

  it("lets vendor-invoice viewers pick vendors for the vendor filter", () => {
    expect(canPickWithPermissions({ VENDOR_INVOICE: view }, "VENDOR")).toBe(true)
    expect(pickerSources({ VENDOR_INVOICE: view }, "VENDOR")).toEqual(["VENDOR_INVOICE"])
  })

  it("lists a module once when it grants by both view and write", () => {
    expect(pickerSources({ VENDOR_INVOICE: edit }, "VENDOR")).toEqual(["VENDOR_INVOICE"])
  })
})
