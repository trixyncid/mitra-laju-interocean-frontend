import { describe, expect, test } from "bun:test"

import { currentJobIdFrom, encodeQuickView } from "./entities"

describe("currentJobIdFrom", () => {
  test("reads the sales job page", () => {
    expect(currentJobIdFrom("/dashboard/sales/abc", null)).toBe("abc")
  })
  test("a sales quick view wins over the page underneath", () => {
    expect(currentJobIdFrom("/dashboard/sales/abc", encodeQuickView("sales", "xyz"))).toBe("xyz")
  })
  test("ignores other pages and other quick views", () => {
    expect(currentJobIdFrom("/dashboard/sales", null)).toBeNull()
    expect(currentJobIdFrom("/dashboard/sales/abc/print", null)).toBeNull()
    expect(currentJobIdFrom("/dashboard/costings", encodeQuickView("costing", "c1"))).toBeNull()
  })
})
