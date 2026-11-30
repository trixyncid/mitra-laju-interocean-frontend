import { describe, expect, test } from "bun:test"

import {
  EMPTY_PIVOT_CONFIG,
  PIVOT_BLANK,
  computePivot,
  fieldFacets,
  flattenPivot,
  pivotToCsv,
  type PivotConfig,
  type PivotField,
} from "./pivot"
import { containerTeu } from "@/app/dashboard/shipments/pivot-fields"

type Row = { customer: string | null; type: string; services: string[]; date: string | null; teu: number | null; amount: string }

const data: Row[] = [
  { customer: "Acme", type: "EXPORT", services: ["Freight", "Trucking"], date: "2026-01-15T12:00:00", teu: 2, amount: "100" },
  { customer: "Acme", type: "IMPORT", services: ["Freight"], date: "2026-02-03T12:00:00", teu: 1, amount: "50" },
  { customer: "Bolt", type: "EXPORT", services: [], date: "2026-02-20T12:00:00", teu: 4, amount: "200" },
  { customer: null, type: "EXPORT", services: ["Trucking"], date: null, teu: null, amount: "10" },
]

const fields: PivotField<Row>[] = [
  { key: "customer", label: "Customer", kind: "dimension", get: (r) => r.customer },
  { key: "type", label: "Type", kind: "dimension", get: (r) => r.type },
  { key: "services", label: "Service", kind: "dimension", get: (r) => r.services },
  { key: "date", label: "Date", kind: "date", get: (r) => r.date },
  { key: "teu", label: "TEU", kind: "measure", get: (r) => r.teu },
  { key: "amount", label: "Amount", kind: "measure", format: "idr", get: (r) => r.amount },
]

const pivot = (config: Partial<PivotConfig>) => computePivot(data, fields, { ...EMPTY_PIVOT_CONFIG, ...config })
const labels = (nodes: { label: string }[]) => nodes.map((n) => n.label)

describe("computePivot", () => {
  test("groups rows, counts by default, blanks last", () => {
    const r = pivot({ rows: ["customer"] })
    expect(labels(r.rows)).toEqual(["Acme", "Bolt", PIVOT_BLANK])
    expect(r.rows.map((n) => n.total.raw[0])).toEqual([2, 1, 1])
    expect(r.grand.total.raw[0]).toBe(4)
    expect(r.values[0].label).toBe("Count")
    expect(r.rows[0].total.rows).toEqual([0, 1])
  })

  test("nested subtotals and columns", () => {
    const r = pivot({ rows: ["customer", "type"], columns: ["type"], values: [{ field: "teu", agg: "sum" }] })
    const acme = r.rows[0]
    expect(labels(acme.children)).toEqual(["EXPORT", "IMPORT"])
    expect(acme.total.raw[0]).toBe(3)
    expect(acme.cells["EXPORT"].raw[0]).toBe(2)
    expect(r.columns.map((c) => c.key)).toEqual(["EXPORT", "IMPORT"])
    expect(r.grand.cells["EXPORT"].raw[0]).toBe(6)
    expect(r.grand.total.raw[0]).toBe(7)
    expect(flattenPivot(r.rows).length).toBe(3 + 4) // 3 groups + Acme×2, Bolt×1, blank×1
  })

  test("two column fields build combined keys", () => {
    const r = pivot({ columns: ["type", "customer"] })
    expect(r.columns.map((c) => c.labels)).toEqual([
      ["EXPORT", "Acme"],
      ["EXPORT", "Bolt"],
      ["EXPORT", PIVOT_BLANK],
      ["IMPORT", "Acme"],
    ])
  })

  test("multi-valued dims count a row under each value; totals de-duplicate", () => {
    const r = pivot({ rows: ["services"] })
    expect(labels(r.rows)).toEqual(["Freight", "Trucking", PIVOT_BLANK])
    expect(r.rows.map((n) => n.total.raw[0])).toEqual([2, 2, 1])
    expect(r.grand.total.raw[0]).toBe(4)
    const nested = pivot({ rows: ["customer", "services"] })
    expect(nested.rows[0].total.raw[0]).toBe(2) // Acme counted once though row 0 has 2 services
  })

  test("date grains", () => {
    const grain = (g: "year" | "quarter" | "month" | "week" | "day") =>
      labels(pivot({ rows: ["date"], dateGrain: { date: g } }).rows)
    expect(grain("year")).toEqual(["2026", PIVOT_BLANK])
    expect(grain("quarter")).toEqual(["Q1 2026", PIVOT_BLANK])
    expect(grain("month")).toEqual(["Jan 2026", "Feb 2026", PIVOT_BLANK])
    expect(grain("week")).toEqual(["Week 3, 2026", "Week 6, 2026", "Week 8, 2026", PIVOT_BLANK])
    expect(grain("day")).toEqual(["15 Jan 2026", "3 Feb 2026", "20 Feb 2026", PIVOT_BLANK])
  })

  test("each aggregation", () => {
    const agg = (a: PivotConfig["values"][number]["agg"], field = "teu") =>
      pivot({ values: [{ field, agg: a }] }).grand.total.raw[0]
    expect(agg("sum")).toBe(7)
    expect(agg("count")).toBe(3) // null TEU not counted
    expect(agg("avg")).toBeCloseTo(7 / 3)
    expect(agg("min")).toBe(1)
    expect(agg("max")).toBe(4)
    expect(agg("distinct", "customer")).toBe(2)
    expect(agg("sum", "amount")).toBe(360) // numeric strings parse
    expect(agg("sum", "customer")).toBe(3) // sum of a dimension falls back to count of values
    const r = pivot({ values: [{ field: "amount", agg: "sum" }, { field: "teu", agg: "avg" }] })
    expect(r.values.map((v) => [v.label, v.format])).toEqual([["Amount", "idr"], ["Average of TEU", "number"]])
  })

  test("show as percentages", () => {
    const base = { rows: ["customer"], columns: ["type"], values: [{ field: "teu", agg: "sum" as const }] }
    const grand = pivot({ ...base, showAs: "pctGrand" })
    expect(grand.rows[0].total.shown[0]).toBeCloseTo(3 / 7)
    expect(grand.values[0].format).toBe("percent")
    const row = pivot({ ...base, showAs: "pctRow" })
    expect(row.rows[0].cells["EXPORT"].shown[0]).toBeCloseTo(2 / 3)
    expect(row.rows[0].total.shown[0]).toBe(1)
    const col = pivot({ ...base, showAs: "pctColumn" })
    expect(col.rows[0].cells["EXPORT"].shown[0]).toBeCloseTo(2 / 6)
    expect(col.grand.cells["IMPORT"].shown[0]).toBe(1)
  })

  test("filters on dimensions, multi-valued dims, blanks and date prefixes", () => {
    expect(pivot({ filters: { type: ["IMPORT"] } }).rowCount).toBe(1)
    expect(pivot({ filters: { services: ["Trucking"] } }).rowCount).toBe(2)
    expect(pivot({ filters: { customer: [PIVOT_BLANK] } }).rowCount).toBe(1)
    expect(pivot({ filters: { date: ["2026-02"] } }).rowCount).toBe(2)
    expect(pivot({ filters: { date: ["2026", PIVOT_BLANK] } }).rowCount).toBe(4)
    expect(pivot({ filters: { date: ["2026-01-15"] } }).rowCount).toBe(1)
    expect(pivot({ filters: { type: [] } }).rowCount).toBe(0)
  })

  test("sort by value and top N", () => {
    const r = pivot({ rows: ["customer"], values: [{ field: "teu", agg: "sum" }], sort: { by: "value", dir: "desc" }, topN: 2 })
    expect(labels(r.rows)).toEqual(["Bolt", "Acme"])
    expect(r.grand.total.raw[0]).toBe(7) // totals keep hidden groups
    const desc = pivot({ rows: ["customer"], sort: { by: "label", dir: "desc" } })
    expect(labels(desc.rows)).toEqual(["Bolt", "Acme", PIVOT_BLANK])
  })

  test("fieldFacets and CSV export", () => {
    expect(fieldFacets(data, fields[2])).toEqual([
      { value: "Freight", count: 2 },
      { value: "Trucking", count: 2 },
      { value: PIVOT_BLANK, count: 1 },
    ])
    const csv = pivotToCsv(pivot({ rows: ["customer"], columns: ["type"] }))
    expect(csv.startsWith("﻿Customer,EXPORT,IMPORT,Total\r\n")).toBe(true)
    expect(csv).toContain("Acme,1,1,2\r\n")
    expect(csv).toContain("Grand total,3,1,4\r\n")
  })

  test("handles 5,000 rows quickly", () => {
    const many = Array.from({ length: 5000 }, (_, i) => ({ ...data[i % 4], customer: `C${i % 200}` }))
    const start = performance.now()
    computePivot(many, fields, { ...EMPTY_PIVOT_CONFIG, rows: ["customer", "services"], columns: ["date"], values: [{ field: "teu", agg: "sum" }] })
    expect(performance.now() - start).toBeLessThan(500)
  })
})

test("containerTeu reads the size name", () => {
  expect(["20GP", "20'", "40HC", "45 ft", "Reefer", null].map(containerTeu)).toEqual([1, 1, 2, 2, null, null])
})

describe("pctParent and zipped fields", () => {
  type Line = { services: string[]; vendors: string[] }
  const lines: Line[] = [
    { services: ["Freight", "Trucking"], vendors: ["A", "B"] },
    { services: ["Freight"], vendors: ["A"] },
    { services: ["Freight", "Trucking"], vendors: ["C", "B"] },
    { services: [], vendors: [] },
  ]
  const lineFields: PivotField<Line>[] = [
    { key: "service", label: "Service", kind: "dimension", get: (r) => r.services },
    { key: "vendor", label: "Vendor", kind: "dimension", zipWith: "service", get: (r) => r.vendors },
  ]
  const run = (config: Partial<PivotConfig>) => computePivot(lines, lineFields, { ...EMPTY_PIVOT_CONFIG, ...config })

  test("zipped fields pair values instead of crossing them", () => {
    const r = run({ rows: ["service", "vendor"] })
    const freight = r.rows[0]
    expect(labels(freight.children)).toEqual(["A", "C"])
    expect(freight.children.map((n) => n.total.raw[0])).toEqual([2, 1])
    expect(labels(r.rows[1].children)).toEqual(["B"])
    // Alone, a zipped field is an ordinary multi-valued dimension.
    expect(labels(run({ rows: ["vendor"] }).rows)).toEqual(["A", "B", "C", PIVOT_BLANK])
  })

  test("pctParent: share of the parent group; top level share of grand total", () => {
    const r = run({ rows: ["service", "vendor"], showAs: "pctParent" })
    const freight = r.rows[0]
    expect(freight.total.shown[0]).toBeCloseTo(3 / 4)
    expect(freight.children.map((n) => n.total.shown[0])).toEqual([2 / 3, 1 / 3])
    expect(r.rows[1].children[0].total.shown[0]).toBe(1)
    expect(r.grand.total.shown[0]).toBe(1)
    expect(r.values[0].format).toBe("percent")
  })

  test("pctParent per column uses the parent's same column", () => {
    const r = pivot({ rows: ["customer", "type"], columns: ["type"], showAs: "pctParent" })
    const acme = r.rows[0]
    expect(acme.cells["EXPORT"].shown[0]).toBeCloseTo(1 / 3) // Acme EXPORT 1 of 3 EXPORT
    expect(acme.children[0].cells["EXPORT"].shown[0]).toBe(1)
  })
})
