"use client"

/**
 * Excel-style pivot table for any list page.
 *
 * Usage (see app/dashboard/shipments/page.tsx):
 *
 *   const all = useAllRows({
 *     queryKey: [...invoiceKeys.lists(), "pivot", filterParams],
 *     fetchPage: (page, pageSize) => invoicesService.getAll({ ...filterParams, page, pageSize }),
 *     enabled: mode === "pivot",
 *   })
 *   <PivotView
 *     fields={INVOICE_PIVOT_FIELDS}          // PivotField<Row>[] from lib/pivot.ts
 *     rows={all.rows} loading={all.isLoading} progress={all.progress}
 *     loadedRows={all.loadedRows} total={all.total} capped={all.capped}
 *     storageKey="invoices"                  // per-page key for the current pivot + saved views
 *     presets={INVOICE_PIVOT_PRESETS}        // optional { name, config }[]
 *     getRowLabel={(row) => row.invoiceNumber}
 *     onOpenRecord={(row) => router.push(`/dashboard/invoices/${row.id}`)}
 *   />
 */

import { useEffect, useMemo, useState } from "react"
import {
  IconArrowsExchange,
  IconChevronsDown,
  IconChevronsUp,
  IconDownload,
  IconFlame,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconRefresh,
  IconTable,
} from "@tabler/icons-react"

import { PivotFieldPanel } from "@/components/pivot/pivot-field-panel"
import { PivotTable, type PivotDrill } from "@/components/pivot/pivot-table"
import { PivotViewsMenu, type PivotPreset } from "@/components/pivot/pivot-views-menu"
import { Button } from "@/components/ui/button"
import { ALL_ROWS_CAP } from "@/hooks/use-all-rows"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { tableShell } from "@/lib/design"
import {
  EMPTY_PIVOT_CONFIG,
  computePivot,
  flattenPivot,
  pivotToCsv,
  type PivotConfig,
  type PivotField,
  type PivotShowAs,
} from "@/lib/pivot"
import { cn } from "@/lib/utils"

export type { PivotPreset }

export type PivotViewProps<T> = {
  fields: PivotField<T>[]
  rows: T[]
  /** Namespaces the remembered pivot and saved views in localStorage, e.g. "shipments". */
  storageKey: string
  /** Built-in views listed before the user's saved ones. */
  presets?: PivotPreset[]
  /** Opens one source row from the drill-down list. */
  onOpenRecord?: (row: T) => void
  /** Text for a source row in the drill-down list. */
  getRowLabel?: (row: T) => string
  loading?: boolean
  /** 0–1 while rows load. */
  progress?: number
  /** Rows loaded so far, for "Loading 300 of 1,240 rows…". */
  loadedRows?: number
  /** All rows the list has (may exceed rows.length when capped). */
  total?: number
  /** True when rows stop at the load cap. */
  capped?: boolean
  /** The load cap passed to useAllRows, if not the default. */
  cap?: number
}

const SHOW_AS: { value: PivotShowAs; label: string }[] = [
  { value: "value", label: "Values" },
  { value: "pctGrand", label: "% of grand total" },
  { value: "pctRow", label: "% of row total" },
  { value: "pctColumn", label: "% of column total" },
  { value: "pctParent", label: "% of parent group" },
]
const SORTS = [
  { value: "label-asc", label: "Label A → Z" },
  { value: "label-desc", label: "Label Z → A" },
  { value: "value-desc", label: "Value high → low" },
  { value: "value-asc", label: "Value low → high" },
]
const TOP_N = ["all", "5", "10", "20", "50"]
const DRILL_LIMIT = 500
const fmt = (n: number) => n.toLocaleString("en-US")

// shortcut: views are per-browser; move to the backend if teams need shared views.
function readStorage<X>(key: string, fallback: X): X {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as X) : fallback
  } catch {
    return fallback
  }
}
function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or blocked: the pivot just won't be remembered.
  }
}
const withDefaults = (config: Partial<PivotConfig> | null | undefined): PivotConfig => ({ ...EMPTY_PIVOT_CONFIG, ...config })

export function PivotView<T>({
  fields,
  rows,
  storageKey,
  presets = [],
  onOpenRecord,
  getRowLabel,
  loading,
  progress = 0,
  loadedRows = 0,
  total = 0,
  capped,
  cap = ALL_ROWS_CAP,
}: PivotViewProps<T>) {
  const currentKey = `pivot:${storageKey}:current`
  const viewsKey = `pivot:${storageKey}:views`
  const [config, setConfig] = useState<PivotConfig>(() => withDefaults(readStorage<Partial<PivotConfig> | null>(currentKey, presets[0]?.config ?? null)))
  const [saved, setSaved] = useState<PivotPreset[]>(() => readStorage<PivotPreset[]>(viewsKey, []))
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [heatmap, setHeatmap] = useState(false)
  const [showFields, setShowFields] = useState(true)
  const [drill, setDrill] = useState<PivotDrill | null>(null)

  useEffect(() => writeStorage(currentKey, config), [currentKey, config])

  const result = useMemo(() => computePivot(rows, fields, config), [rows, fields, config])
  const hasLayout = config.rows.length + config.columns.length + config.values.length > 0

  const update = (next: PivotConfig) => {
    setConfig(next)
    setCollapsed(new Set())
  }
  const saveViews = (next: PivotPreset[]) => {
    setSaved(next)
    writeStorage(viewsKey, next)
  }

  const exportCsv = () => {
    const blob = new Blob([pivotToCsv(result)], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${storageKey}-pivot-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const drillRows = drill ? drill.rows.slice(0, DRILL_LIMIT).map((i) => rows[i]) : []

  return (
    <div className="flex flex-col gap-4">
      {loading ? (
        <div className="flex flex-col gap-2" role="status" aria-live="polite">
          <p className="text-sm text-muted-foreground">
            {total ? `Loading ${fmt(loadedRows)} of ${fmt(Math.min(total, cap))} rows…` : "Loading rows…"}
          </p>
          <Progress value={progress * 100} aria-label="Rows loaded" />
        </div>
      ) : capped ? (
        <p className="rounded-lg bg-[var(--mli-warning-container)] px-3 py-2 text-sm text-[var(--mli-on-warning-container)]" role="status">
          The pivot uses the first {fmt(rows.length)} of {fmt(total)} rows. Narrow the list with search or column filters to include every row.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Pivot options">
        <Button
          type="button"
          variant="outline"
          aria-pressed={showFields}
          onClick={() => setShowFields((v) => !v)}
        >
          {showFields ? <IconLayoutSidebarLeftCollapse /> : <IconLayoutSidebarLeftExpand />}
          {showFields ? "Hide fields" : "Show fields"}
        </Button>
        <ToolbarSelect
          label="Show values as"
          value={config.showAs}
          options={SHOW_AS}
          onChange={(value) => setConfig({ ...config, showAs: value as PivotShowAs })}
        />
        <ToolbarSelect
          label="Sort rows"
          value={`${config.sort.by}-${config.sort.dir}`}
          options={SORTS}
          onChange={(value) => {
            const [by, dir] = value.split("-") as [PivotConfig["sort"]["by"], PivotConfig["sort"]["dir"]]
            setConfig({ ...config, sort: { by, dir } })
          }}
        />
        <ToolbarSelect
          label="Show top"
          value={config.topN ? String(config.topN) : "all"}
          options={TOP_N.map((n) => ({ value: n, label: n === "all" ? "All groups" : `Top ${n}` }))}
          onChange={(value) => setConfig({ ...config, topN: value === "all" ? undefined : Number(value) })}
        />
        <Button type="button" variant="outline" aria-pressed={heatmap} onClick={() => setHeatmap((v) => !v)}>
          <IconFlame className={cn(heatmap && "text-primary")} />
          Heatmap
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setCollapsed(new Set())}
          disabled={!collapsed.size}
        >
          <IconChevronsDown />
          Expand all
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setCollapsed(new Set(flattenPivot(result.rows).filter((n) => n.children.length).map((n) => n.key)))}
          disabled={config.rows.length < 2}
        >
          <IconChevronsUp />
          Collapse all
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => update({ ...config, rows: config.columns, columns: config.rows.slice(0, 2) })}
          disabled={!config.rows.length && !config.columns.length}
          title={config.rows.length > 2 ? "Columns take the first 2 row fields" : undefined}
        >
          <IconArrowsExchange />
          Swap rows and columns
        </Button>
        <Button type="button" variant="outline" onClick={() => update(EMPTY_PIVOT_CONFIG)} disabled={!hasLayout && !Object.keys(config.filters).length}>
          <IconRefresh />
          Reset
        </Button>
        <div className="ml-auto flex gap-2">
          <PivotViewsMenu
            presets={presets}
            saved={saved}
            onLoad={(view) => update(withDefaults(view.config))}
            onSave={(name) => saveViews([...saved.filter((v) => v.name !== name), { name, config }])}
            onDelete={(name) => saveViews(saved.filter((v) => v.name !== name))}
          />
          <Button type="button" variant="outline" onClick={exportCsv} disabled={!hasLayout || loading}>
            <IconDownload />
            Export CSV
          </Button>
        </div>
      </div>

      <div className={cn("grid gap-4", showFields && "lg:grid-cols-[17rem_minmax(0,1fr)]")}>
        {showFields ? (
          <aside aria-label="Pivot fields" className="rounded-lg border border-border bg-card p-3">
            <PivotFieldPanel fields={fields} rows={rows} config={config} onChange={update} />
          </aside>
        ) : null}

        <div className="min-w-0">
          {!loading && (rows.length === 0 || (hasLayout && result.rowCount === 0)) ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-8 text-center">
              <IconTable className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">{rows.length === 0 ? "Nothing to analyse yet" : "The pivot filters hide every row"}</p>
              <p className="max-w-md text-sm text-muted-foreground">
                {rows.length === 0
                  ? "No records match the table's search and filters. Records appear here as soon as they're added or the filters are cleared."
                  : "Remove or widen a field under Filters to bring rows back."}
              </p>
            </div>
          ) : !hasLayout ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-8 text-center">
              <IconTable className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">Build a pivot</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Add a field to Rows, e.g. Customer. Then add Values to total them, Columns to split them, or Filters to narrow them. Or pick a view under Views.
              </p>
            </div>
          ) : (
            <>
              <p className="mb-2 text-xs text-muted-foreground">
                {fmt(result.rowCount)} of {fmt(rows.length)} rows after pivot filters. Select a number to see its rows.
              </p>
              <div className={cn(tableShell, "max-h-[70vh] overflow-auto")}>
                <PivotTable
                  result={result}
                  collapsed={collapsed}
                  onToggle={(key) =>
                    setCollapsed((prev) => {
                      const next = new Set(prev)
                      if (!next.delete(key)) next.add(key)
                      return next
                    })
                  }
                  heatmap={heatmap}
                  onDrill={setDrill}
                />
              </div>
            </>
          )}
        </div>
      </div>

      <Sheet open={!!drill} onOpenChange={(open) => !open && setDrill(null)}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{drill?.title}</SheetTitle>
            <SheetDescription>
              {drill ? `${fmt(drill.rows.length)} source ${drill.rows.length === 1 ? "row" : "rows"}` : null}
              {drill && drill.rows.length > DRILL_LIMIT ? ` — showing the first ${fmt(DRILL_LIMIT)}` : null}
            </SheetDescription>
          </SheetHeader>
          <ul className="flex-1 overflow-y-auto px-2 pb-4">
            {drillRows.map((row, index) => {
              const label = getRowLabel?.(row) ?? `Row ${index + 1}`
              return (
                <li key={index}>
                  {onOpenRecord ? (
                    <button
                      type="button"
                      onClick={() => onOpenRecord(row)}
                      className="w-full cursor-pointer truncate rounded-md px-2 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                    >
                      {label}
                    </button>
                  ) : (
                    <span className="block truncate px-2 py-2 text-sm">{label}</span>
                  )}
                </li>
              )
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function ToolbarSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
