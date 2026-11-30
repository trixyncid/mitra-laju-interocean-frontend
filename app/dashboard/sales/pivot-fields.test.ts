import { describe, expect, test } from "bun:test"

import { COSTING_PIVOT_FIELDS, COSTING_PIVOT_PRESETS } from "@/app/dashboard/costings/pivot-fields"
import { SELLING_PIVOT_FIELDS, SELLING_PIVOT_PRESETS } from "@/app/dashboard/sellings/pivot-fields"
import { SALES_PIVOT_FIELDS, SALES_PIVOT_PRESETS } from "./pivot-fields"
import type { Selling } from "@/lib/types/selling"

describe("commercial pivot presets", () => {
  test.each([
    ["sales", SALES_PIVOT_FIELDS, SALES_PIVOT_PRESETS],
    ["costing", COSTING_PIVOT_FIELDS, COSTING_PIVOT_PRESETS],
    ["selling", SELLING_PIVOT_FIELDS, SELLING_PIVOT_PRESETS],
  ] as const)("%s presets only use known fields", (_, fields, presets) => {
    const keys = new Set(fields.map((f) => f.key))
    for (const { config } of presets) {
      const used = [
        ...(config.rows ?? []),
        ...(config.columns ?? []),
        ...(config.values ?? []).map((v) => v.field),
        ...Object.keys(config.filters ?? {}),
      ]
      for (const key of used) expect(keys.has(key)).toBe(true)
    }
  })
})

describe("selling pivot fields", () => {
  const line = (invoice: Selling["customerInvoice"]) =>
    ({ quantity: 2, price: "100", currencyPrice: "1", vatPercentage: "0", pph23Percentage: "0", costings: [], customerInvoice: invoice }) as unknown as Selling
  const get = (key: string, row: Selling) => SELLING_PIVOT_FIELDS.find((f) => f.key === key)!.get(row)

  test("billing and not-billed revenue follow the invoice", () => {
    expect(get("billing", line(null))).toBe("Not billed")
    expect(get("unbilled", line(null))).toBe(200)
    const paid = line({ id: "i", customerInvoiceNumber: "INV1", customerInvoiceStatus: "PAID" })
    expect(get("billing", paid)).toBe("Billed, paid")
    expect(get("unbilled", paid)).toBe(0)
  })
})
