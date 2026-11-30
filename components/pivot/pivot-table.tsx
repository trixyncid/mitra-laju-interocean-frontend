"use client"

import { Fragment, useMemo } from "react"
import { IconChevronRight } from "@tabler/icons-react"

import { formatIdr } from "@/components/dashboard/overview-card"
import { tableHeaderCell } from "@/lib/design"
import { flattenPivot, formatPivotValue, type PivotCell, type PivotNode, type PivotResult } from "@/lib/pivot"
import { cn } from "@/lib/utils"

export type PivotDrill = { title: string; rows: number[] }

const th = cn(tableHeaderCell, "border-b border-r border-border bg-muted px-3 py-2.5")
const td = "border-b border-r border-border/70 px-0 py-0 text-right text-sm tabular-nums whitespace-nowrap"

export function PivotTable({
  result,
  collapsed,
  onToggle,
  heatmap,
  onDrill,
}: {
  result: PivotResult
  collapsed: Set<string>
  onToggle: (key: string) => void
  heatmap: boolean
  onDrill: (drill: PivotDrill) => void
}) {
  const { values, columns, columnFields, rowFields } = result
  const multi = values.length > 1
  const visible = useMemo(() => flattenPivot(result.rows, (node) => !collapsed.has(node.key)), [result.rows, collapsed])

  // Heat scale per value: min..max over the inner cells (not totals).
  const ranges = useMemo(() => {
    if (!heatmap) return null
    const ranges = values.map(() => ({ min: Infinity, max: -Infinity }))
    for (const node of flattenPivot(result.rows)) {
      if (node.children.length) continue
      const cells = columns.length ? columns.map((c) => node.cells[c.key]) : [node.total]
      for (const cell of cells) {
        cell?.shown.forEach((value, v) => {
          if (value === null) return
          ranges[v].min = Math.min(ranges[v].min, value)
          ranges[v].max = Math.max(ranges[v].max, value)
        })
      }
    }
    return ranges
  }, [heatmap, values, columns, result.rows])

  const format = (value: number | null, v: number) => formatPivotValue(value, values[v].format, formatIdr)
  const rowTitle = (node: PivotNode) => {
    const path = node.key.split("\u001f")
    return path.length > 1 ? `${node.label} (${path.slice(0, -1).join(" › ")})` : node.label
  }

  const valueCell = (cell: PivotCell | undefined, v: number, title: string, strong: boolean, shade: boolean) => {
    const value = cell?.shown[v] ?? null
    let background: string | undefined
    if (shade && ranges && value !== null) {
      const { min, max } = ranges[v]
      const t = max > min ? (value - min) / (max - min) : 1
      background = `color-mix(in oklab, var(--chart-2) ${Math.round(8 + t * 42)}%, transparent)`
    }
    return (
      <td className={cn(td, strong && "font-semibold")} style={background ? { background } : undefined}>
        {cell && cell.rows.length ? (
          <button
            type="button"
            onClick={() => onDrill({ title, rows: cell.rows })}
            aria-label={`${title}: ${format(value, v) || "empty"}. Show ${cell.rows.length} source rows`}
            className="block w-full cursor-pointer px-3 py-2 text-right hover:bg-muted/70 focus-visible:bg-muted focus-visible:outline-none"
          >
            {format(value, v)}
          </button>
        ) : (
          <span className="block px-3 py-2 text-muted-foreground"> </span>
        )}
      </td>
    )
  }

  const valueCells = (node: PivotNode, title: string, strong: boolean) => (
    <>
      {columns.map((col) =>
        values.map((_, v) => (
          <Fragment key={`${col.key}-${v}`}>
            {valueCell(node.cells[col.key], v, `${title} · ${col.labels.join(" · ")}`, strong, !strong && !node.children.length)}
          </Fragment>
        ))
      )}
      {values.map((_, v) => (
        <Fragment key={`total-${v}`}>
          {valueCell(node.total, v, columns.length ? `${title} · Total` : title, strong || columns.length > 0, !columns.length && !node.children.length && !strong)}
        </Fragment>
      ))}
    </>
  )

  // Header: one row per column field, plus a row of value names when there are several values.
  const levels = columnFields.length
  const headerRows = Math.max(1, levels + (multi ? 1 : 0))
  const cornerLabel = rowFields.map((f) => f.label).join(" › ") || "Rows"
  const groups = (level: number) => {
    const out: { label: string; span: number; key: string }[] = []
    for (const col of columns) {
      const prefix = col.labels.slice(0, level + 1).join("\u001f")
      const last = out[out.length - 1]
      if (last && last.key === prefix) last.span += values.length
      else out.push({ key: prefix, label: col.labels[level], span: values.length })
    }
    return out
  }

  return (
    <table className="w-max min-w-full border-separate border-spacing-0 text-sm">
      <caption className="sr-only">
        Pivot of {values.map((v) => v.label).join(", ")}
        {rowFields.length ? ` by ${rowFields.map((f) => f.label).join(", ")}` : ""}
        {columnFields.length ? ` across ${columnFields.map((f) => f.label).join(", ")}` : ""}
      </caption>
      <thead className="sticky top-0 z-20">
        {Array.from({ length: headerRows }, (_, r) => (
          <tr key={r}>
            {r === 0 ? (
              <th scope="col" rowSpan={headerRows} className={cn(th, "sticky left-0 z-30 min-w-48 align-bottom")}>
                {cornerLabel}
                {!multi ? <span className="block text-[11px] font-normal">{values[0].label}</span> : null}
              </th>
            ) : null}
            {r < levels
              ? groups(r).map((group) => (
                  <th key={group.key} scope="colgroup" colSpan={group.span} className={cn(th, "text-right")}>
                    {group.label}
                  </th>
                ))
              : columns.flatMap((col) =>
                  values.map((spec, v) => (
                    <th key={`${col.key}-${v}`} scope="col" className={cn(th, "text-right")}>
                      {spec.label}
                    </th>
                  ))
                )}
            {r === 0 && levels ? (
              <th scope="colgroup" colSpan={values.length} rowSpan={levels} className={cn(th, "text-right")}>
                Total
              </th>
            ) : null}
            {(levels ? r === levels : r === 0)
              ? values.map((spec, v) => (
                  <th key={`total-${v}`} scope="col" className={cn(th, "text-right")}>
                    {spec.label}
                  </th>
                ))
              : null}
          </tr>
        ))}
      </thead>
      <tbody>
        {visible.map((node) => {
          const hasChildren = node.children.length > 0
          const open = !collapsed.has(node.key)
          return (
            <tr key={node.key} className={cn(hasChildren && "bg-muted/25")}>
              <th
                scope="row"
                className={cn(
                  "sticky left-0 z-10 border-r border-b border-border/70 bg-card px-3 py-2 text-left font-normal whitespace-nowrap",
                  hasChildren && "font-medium"
                )}
              >
                <span className="flex items-center gap-1" style={{ paddingLeft: node.depth * 18 }}>
                  {hasChildren ? (
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-label={`${open ? "Collapse" : "Expand"} ${node.label}`}
                      onClick={() => onToggle(node.key)}
                      className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
                    >
                      <IconChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} />
                    </button>
                  ) : rowFields.length > 1 ? (
                    <span className="w-6 shrink-0" />
                  ) : null}
                  <span className="max-w-[22rem] truncate" title={node.label}>
                    {node.label}
                  </span>
                </span>
              </th>
              {valueCells(node, rowTitle(node), hasChildren)}
            </tr>
          )
        })}
        <tr className="bg-muted">
          <th scope="row" className="sticky left-0 z-10 border-r border-border bg-muted px-3 py-2.5 text-left font-semibold">
            Grand total
          </th>
          {valueCells(result.grand, "Grand total", true)}
        </tr>
      </tbody>
    </table>
  )
}
