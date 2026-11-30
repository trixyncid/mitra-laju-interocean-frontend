import { describe, expect, test } from "bun:test"

import { transitDays } from "./pivot-fields"

describe("transitDays", () => {
  test("counts calendar days from ETD to ETA", () => {
    expect(transitDays({ etd: "2026-03-01", eta: "2026-03-15T00:00:00.000Z" })).toBe(14)
  })
  test("is blank until both dates are known", () => {
    expect(transitDays({ etd: "2026-03-01", eta: null })).toBeNull()
    expect(transitDays({ etd: undefined, eta: "2026-03-15" })).toBeNull()
  })
})
