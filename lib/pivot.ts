/**
 * Excel-style pivot engine. Pure: no React, no DOM — the UI lives in
 * components/pivot. Aggregates run on each group's own source rows (not by
 * adding up children), so averages, distinct counts and multi-valued
 * dimensions stay correct at every subtotal level.
 */

export type PivotRaw = string | number | Date | null | undefined

export type PivotField<T> = {
  key: string
  label: string
  kind: "dimension" | "date" | "measure"
  /**
   * The row's value. A dimension may return string[] (e.g. a shipment's
   * services): the row is counted under each value, and every total above
   * that level counts it once (totals de-duplicate, so they can be less than
   * the sum of their children).
   */
  get: (row: T) => PivotRaw | string[]
  format?: "number" | "idr" | "percent"
  /**
   * For a multi-valued dimension whose i-th value belongs to the i-th value of
   * another multi-valued field (e.g. each service line's vendor ↔ its service).
   * When both are in rows (or both in columns), values are paired instead of
   * crossed, so "Freight › vendor" only lists Freight's vendors.
   */
  zipWith?: string
}

export type PivotAgg = "count" | "sum" | "avg" | "min" | "max" | "distinct"
export type DateGrain = "year" | "quarter" | "month" | "week" | "day"
/** pctParent: % of the parent row group (top level: % of grand total). */
export type PivotShowAs = "value" | "pctGrand" | "pctRow" | "pctColumn" | "pctParent"

export type PivotConfig = {
  rows: string[]
  /** 0–2 dimensions. */
  columns: string[]
  values: { field: string; agg: PivotAgg }[]
  /**
   * Included bucket keys per field; an absent field means all values. Keys
   * are the dimension text (PIVOT_BLANK for empty). For date fields they are
   * "2026", "2026-10" or "2026-10-05" (a year or month covers its days).
   */
  filters: Record<string, string[]>
  /** Fields shown in the Filters zone, even while they still include everything. */
  filterFields?: string[]
  /** Grain for date fields in rows/columns; month when absent. */
  dateGrain: Record<string, DateGrain>
  showAs: PivotShowAs
  sort: { by: "label" | "value"; dir: "asc" | "desc" }
  /** Keep only the first N groups at each row level, after sorting. Totals still include the rest. */
  topN?: number
}

export const PIVOT_BLANK = "(blank)"

export const EMPTY_PIVOT_CONFIG: PivotConfig = {
  rows: [],
  columns: [],
  values: [],
  filters: {},
  dateGrain: {},
  showAs: "value",
  sort: { by: "label", dir: "asc" },
}

export const AGG_LABELS: Record<PivotAgg, string> = {
  count: "Count",
  sum: "Sum",
  avg: "Average",
  min: "Min",
  max: "Max",
  distinct: "Distinct count",
}

export const GRAIN_LABELS: Record<DateGrain, string> = {
  year: "Year",
  quarter: "Quarter",
  month: "Month",
  week: "Week",
  day: "Day",
}

/** One aggregated block: its source rows, raw values and values after "show as" (one per value spec). */
export type PivotCell = { rows: number[]; raw: (number | null)[]; shown: (number | null)[] }

export type PivotNode = {
  /** Unique path key, e.g. "Acme\u001f2026-03". */
  key: string
  label: string
  depth: number
  children: PivotNode[]
  /** Cells by column key. */
  cells: Record<string, PivotCell>
  /** Row total across all columns. */
  total: PivotCell
}

export type PivotColumn = { key: string; labels: string[] }

export type PivotValueSpec = {
  field: string | null
  agg: PivotAgg
  label: string
  format: "number" | "idr" | "percent"
}

export type PivotResult = {
  rowFields: { key: string; label: string }[]
  columnFields: { key: string; label: string }[]
  values: PivotValueSpec[]
  /** Leaf columns, sorted by label. Empty when there are no column fields (only totals). */
  columns: PivotColumn[]
  /** Top-level row groups. */
  rows: PivotNode[]
  /** Grand total: `cells` are column totals, `total` is the grand total. */
  grand: PivotNode
  /** Rows left after filters. */
  rowCount: number
}

const SEP = "\u001f"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const pad = (n: number) => String(n).padStart(2, "0")

type Bucket = { key: string; label: string }
const BLANK_BUCKET: Bucket = { key: PIVOT_BLANK, label: PIVOT_BLANK }

function toDate(value: PivotRaw | string[]): Date | null {
  if (value == null || value === "" || Array.isArray(value)) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** "2026-03-05" in local time; the key date filters match against. */
export function dayKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function isoWeek(date: Date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1)
  return { year: d.getUTCFullYear(), week: Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7) }
}

export function dateBucket(date: Date, grain: DateGrain): Bucket {
  const y = date.getFullYear()
  const m = date.getMonth()
  switch (grain) {
    case "year":
      return { key: String(y), label: String(y) }
    case "quarter": {
      const q = Math.floor(m / 3) + 1
      return { key: `${y}-Q${q}`, label: `Q${q} ${y}` }
    }
    case "month":
      return { key: `${y}-${pad(m + 1)}`, label: `${MONTHS[m]} ${y}` }
    case "week": {
      const w = isoWeek(date)
      return { key: `${w.year}-W${pad(w.week)}`, label: `Week ${w.week}, ${w.year}` }
    }
    case "day":
      return { key: dayKey(date), label: `${date.getDate()} ${MONTHS[m]} ${y}` }
  }
}

function textOf(value: PivotRaw): string {
  if (value == null) return ""
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : dayKey(value)
  return String(value).trim()
}

/** The buckets a row falls in for one field (several for multi-valued dimensions). */
function bucketsOf<T>(field: PivotField<T>, row: T, grain: DateGrain, dedupe = true): Bucket[] {
  const value = field.get(row)
  if (field.kind === "date") {
    const date = toDate(value)
    return [date ? dateBucket(date, grain) : BLANK_BUCKET]
  }
  const list = Array.isArray(value) ? value : [value]
  const seen = new Set<string>()
  const out: Bucket[] = []
  for (const item of list) {
    const text = textOf(item)
    const key = text || PIVOT_BLANK
    if (dedupe && seen.has(key)) continue
    seen.add(key)
    out.push({ key, label: key })
  }
  return out.length ? out : [BLANK_BUCKET]
}

/** Filter keys a row offers for a field: dimension text, or the day key for dates. */
function filterKeysOf<T>(field: PivotField<T>, row: T): string[] {
  const value = field.get(row)
  if (field.kind === "date") {
    const date = toDate(value)
    return [date ? dayKey(date) : PIVOT_BLANK]
  }
  const list = Array.isArray(value) ? value : [value]
  const keys = list.map((item) => textOf(item) || PIVOT_BLANK)
  return keys.length ? keys : [PIVOT_BLANK]
}

function passes(keys: string[], included: Set<string>, isDate: boolean) {
  for (const key of keys) {
    if (included.has(key)) return true
    if (isDate && key !== PIVOT_BLANK) {
      if (included.has(key.slice(0, 4)) || included.has(key.slice(0, 7))) return true
    }
  }
  return false
}

/**
 * The bucket values a field offers, with row counts — for the filter picker.
 * Dates give day keys ("2026-03-05").
 */
export function fieldFacets<T>(rows: T[], field: PivotField<T>): { value: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const row of rows) {
    for (const key of new Set(filterKeysOf(field, row))) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => compareKeys(a.value, b.value))
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" })

/** Blanks last, otherwise natural order. */
function compareKeys(a: string, b: string) {
  if (a === b) return 0
  if (a === PIVOT_BLANK) return 1
  if (b === PIVOT_BLANK) return -1
  return collator.compare(a, b)
}

function toNumber(value: PivotRaw | string[]): number | null {
  if (value == null || value === "" || Array.isArray(value)) return null
  if (typeof value === "number") return Number.isFinite(value) ? value : null
  if (value instanceof Date) return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function aggregate(rows: number[], agg: PivotAgg, nums: (number | null)[] | null, texts: string[][] | null): number | null {
  if (!nums && !texts) return rows.length // row count
  if (agg === "distinct" || (agg === "count" && texts)) {
    const set = new Set<string>()
    let count = 0
    for (const i of rows) {
      for (const t of texts![i]) {
        if (agg === "distinct") set.add(t)
        else count++
      }
    }
    return agg === "distinct" ? set.size : count
  }
  let count = 0
  let sum = 0
  let min = Infinity
  let max = -Infinity
  for (const i of rows) {
    const n = nums![i]
    if (n === null) continue
    count++
    sum += n
    if (n < min) min = n
    if (n > max) max = n
  }
  switch (agg) {
    case "count":
      return count
    case "sum":
      return sum
    case "avg":
      return count ? sum / count : null
    case "min":
      return count ? min : null
    case "max":
      return count ? max : null
  }
  return null
}

/** Every bucket path for a row: crossed, except zipped fields pair with their partner's value. */
function paths<T>(fields: PivotField<T>[], row: T, grainOf: (field: PivotField<T>) => DateGrain): Bucket[][] {
  const partner = fields.map((f, d) => (f.zipWith ? fields.findIndex((g, j) => j < d && g.key === f.zipWith) : -1))
  const zipped = new Set(partner.flatMap((p, d) => (p >= 0 ? [p, d] : [])))
  // Paired lists keep duplicates so indexes line up.
  const lists = fields.map((f, d) => bucketsOf(f, row, grainOf(f), !zipped.has(d)))
  const out: Bucket[][] = []
  const walk = (d: number, path: Bucket[], idx: number[]) => {
    if (d === fields.length) return void out.push(path)
    const p = partner[d]
    if (p >= 0) {
      const i = idx[p]
      return walk(d + 1, [...path, lists[d][i] ?? BLANK_BUCKET], [...idx, i])
    }
    lists[d].forEach((bucket, i) => walk(d + 1, [...path, bucket], [...idx, i]))
  }
  walk(0, [], [])
  return out
}

const emptyCell = (): PivotCell => ({ rows: [], raw: [], shown: [] })

function push(cell: PivotCell, i: number) {
  // Rows are visited in order, so a repeat (multi-valued path) is always the last entry.
  if (cell.rows[cell.rows.length - 1] !== i) cell.rows.push(i)
}

export function computePivot<T>(data: T[], fields: PivotField<T>[], config: PivotConfig): PivotResult {
  const byKey = new Map(fields.map((field) => [field.key, field]))
  const pick = (keys: string[]) => keys.map((key) => byKey.get(key)).filter((f): f is PivotField<T> => !!f)
  const rowFields = pick(config.rows)
  const columnFields = pick(config.columns).slice(0, 2)
  const grainOf = (field: PivotField<T>) => config.dateGrain[field.key] ?? "month"

  // 1. Filters.
  const filters = Object.entries(config.filters)
    .map(([key, values]) => ({ field: byKey.get(key), included: new Set(values) }))
    .filter((f): f is { field: PivotField<T>; included: Set<string> } => !!f.field)
  const kept: number[] = []
  data.forEach((row, i) => {
    for (const { field, included } of filters) {
      if (!passes(filterKeysOf(field, row), included, field.kind === "date")) return
    }
    kept.push(i)
  })

  // 2. Value specs and their per-row inputs (computed once).
  const specs: PivotValueSpec[] = []
  const inputs: { nums: (number | null)[] | null; texts: string[][] | null }[] = []
  for (const value of config.values) {
    const field = byKey.get(value.field)
    if (!field) continue
    const numeric = field.kind === "measure" && value.agg !== "distinct"
    const nums = numeric ? data.map((row) => toNumber(field.get(row))) : null
    const texts = numeric
      ? null
      : data.map((row) => bucketsOf(field, row, "day").filter((b) => b !== BLANK_BUCKET && b.key !== PIVOT_BLANK).map((b) => b.key))
    // sum/avg/min/max on a non-measure fall back to count.
    const agg = numeric || value.agg === "distinct" ? value.agg : "count"
    specs.push({
      field: field.key,
      agg,
      label: agg === "sum" ? field.label : `${AGG_LABELS[agg]} of ${field.label}`,
      format: agg === "count" || agg === "distinct" ? "number" : (field.format ?? "number"),
    })
    inputs.push({ nums, texts })
  }
  if (!specs.length) {
    specs.push({ field: null, agg: "count", label: "Count", format: "number" })
    inputs.push({ nums: null, texts: null })
  }

  // 3. Group: every row lands in each prefix of its row path, for each column path and the total.
  const grand: PivotNode = { key: "", label: "Grand total", depth: -1, children: [], cells: {}, total: emptyCell() }
  const nodes = new Map<string, PivotNode>()
  const sortKeys = new Map<string, string>()
  const parents = new Map<PivotNode, PivotNode>()
  const columnMap = new Map<string, PivotColumn>()
  const columnSort = new Map<string, string[]>()

  for (const i of kept) {
    const row = data[i]
    const rowPaths = paths(rowFields, row, grainOf)
    const colPaths = columnFields.length ? paths(columnFields, row, grainOf) : []
    const colKeys = colPaths.map((path) => {
      const key = path.map((b) => b.key).join(SEP)
      if (!columnMap.has(key)) {
        columnMap.set(key, { key, labels: path.map((b) => b.label) })
        columnSort.set(key, path.map((b) => b.key))
      }
      return key
    })
    const add = (node: PivotNode) => {
      push(node.total, i)
      for (const key of colKeys) push((node.cells[key] ??= emptyCell()), i)
    }
    add(grand)
    for (const path of rowPaths) {
      let parent = grand
      let key = ""
      for (let depth = 0; depth < path.length; depth++) {
        key = depth ? `${key}${SEP}${path[depth].key}` : path[depth].key
        let node = nodes.get(key)
        if (!node) {
          node = { key, label: path[depth].label, depth, children: [], cells: {}, total: emptyCell() }
          nodes.set(key, node)
          parents.set(node, parent)
          sortKeys.set(key, path[depth].key)
          parent.children.push(node)
        }
        add(node)
        parent = node
      }
    }
  }

  // 4. Aggregate.
  const fill = (cell: PivotCell) => {
    cell.raw = specs.map((_, v) => aggregate(cell.rows, specs[v].agg, inputs[v].nums, inputs[v].texts))
  }
  const all = [grand, ...nodes.values()]
  for (const node of all) {
    fill(node.total)
    for (const cell of Object.values(node.cells)) fill(cell)
  }

  // 5. Show as.
  const ratio = (value: number | null, base: number | null) =>
    value === null || base === null || base === 0 ? null : value / base
  for (const node of all) {
    const apply = (cell: PivotCell, columnKey: string | null) => {
      cell.shown = cell.raw.map((value, v) => {
        switch (config.showAs) {
          case "value":
            return value
          case "pctGrand":
            return ratio(value, grand.total.raw[v])
          case "pctRow":
            return ratio(value, node.total.raw[v])
          case "pctColumn":
            return ratio(value, columnKey === null ? grand.total.raw[v] : (grand.cells[columnKey]?.raw[v] ?? null))
          case "pctParent": {
            const parent = parents.get(node) ?? grand
            return ratio(value, columnKey === null ? parent.total.raw[v] : (parent.cells[columnKey]?.raw[v] ?? null))
          }
        }
      })
    }
    apply(node.total, null)
    for (const [key, cell] of Object.entries(node.cells)) apply(cell, key)
  }
  if (config.showAs !== "value") for (const spec of specs) spec.format = "percent"

  // 6. Sort (and top N) each level.
  const dir = config.sort.dir === "desc" ? -1 : 1
  const sortLevel = (list: PivotNode[]): PivotNode[] => {
    list.sort((a, b) => {
      const ka = sortKeys.get(a.key)!
      const kb = sortKeys.get(b.key)!
      if (config.sort.by === "value") {
        const va = a.total.raw[0] ?? -Infinity
        const vb = b.total.raw[0] ?? -Infinity
        if (va !== vb) return (va - vb) * dir
      } else if (ka === PIVOT_BLANK || kb === PIVOT_BLANK) {
        return compareKeys(ka, kb) // blanks stay last
      }
      return compareKeys(ka, kb) * (config.sort.by === "label" ? dir : 1)
    })
    const out = config.topN && config.topN > 0 ? list.slice(0, config.topN) : list
    for (const node of out) node.children = sortLevel(node.children)
    return out
  }
  grand.children = sortLevel(grand.children)

  const columns = [...columnMap.values()].sort((a, b) => {
    const ka = columnSort.get(a.key)!
    const kb = columnSort.get(b.key)!
    for (let d = 0; d < ka.length; d++) {
      const c = compareKeys(ka[d], kb[d])
      if (c) return c
    }
    return 0
  })

  return {
    rowFields: rowFields.map(({ key, label }) => ({ key, label })),
    columnFields: columnFields.map(({ key, label }) => ({ key, label })),
    values: specs,
    columns,
    rows: grand.children,
    grand,
    rowCount: kept.length,
  }
}

/** Visible rows in display order: each group, its children when expanded, then nothing (subtotal is the group row). */
export function flattenPivot(rows: PivotNode[], isExpanded: (node: PivotNode) => boolean = () => true): PivotNode[] {
  const out: PivotNode[] = []
  const walk = (list: PivotNode[]) => {
    for (const node of list) {
      out.push(node)
      if (node.children.length && isExpanded(node)) walk(node.children)
    }
  }
  walk(rows)
  return out
}

export function formatPivotValue(value: number | null, format: PivotValueSpec["format"], formatIdr: (n: number) => string) {
  if (value === null) return ""
  if (format === "percent") return `${(value * 100).toFixed(1)}%`
  if (format === "idr") return formatIdr(value)
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 })
}

function csvCell(value: string | number | null) {
  if (value === null) return ""
  const text = String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/**
 * The whole pivot (all groups expanded) as CSV with a UTF-8 BOM so Excel
 * reads it. Numbers are raw (Excel can sum them); percentages read "12.5%".
 */
export function pivotToCsv(result: PivotResult): string {
  const rowHeads = result.rowFields.length ? result.rowFields.map((f) => f.label) : [""]
  const multi = result.values.length > 1
  const valueHead = (prefix: string, spec: PivotValueSpec) =>
    prefix ? (multi ? `${prefix} - ${spec.label}` : prefix) : spec.label
  const header = [
    ...rowHeads,
    ...result.columns.flatMap((col) => result.values.map((spec) => valueHead(col.labels.join(" / "), spec))),
    ...result.values.map((spec) => valueHead(result.columns.length ? "Total" : "", spec)),
  ]
  const numbers = (node: PivotNode) => [
    ...result.columns.flatMap((col) => result.values.map((spec, v) => csvNumber(node.cells[col.key]?.shown[v] ?? null, spec))),
    ...result.values.map((spec, v) => csvNumber(node.total.shown[v], spec)),
  ]
  const lines = [header.map(csvCell).join(",")]
  for (const node of flattenPivot(result.rows)) {
    const labels = rowHeads.map((_, d) => (d === node.depth ? node.label : ""))
    lines.push([...labels, ...numbers(node)].map(csvCell).join(","))
  }
  lines.push([...rowHeads.map((_, d) => (d === 0 ? "Grand total" : "")), ...numbers(result.grand)].map(csvCell).join(","))
  return `﻿${lines.join("\r\n")}\r\n`
}

function csvNumber(value: number | null, spec: PivotValueSpec) {
  if (value === null) return null
  if (spec.format === "percent") return `${Math.round(value * 10000) / 100}%`
  return Math.round(value * 100) / 100
}
