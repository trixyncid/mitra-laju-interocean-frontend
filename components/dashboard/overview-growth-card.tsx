"use client"

import { useState } from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { SHIPMENT_TYPES, type InsightsData, type ShipmentType } from "@/app/dashboard/dashboard-types"
import { formatCount, OverviewCard, percentChange } from "@/components/dashboard/overview-card"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { cn } from "@/lib/utils"

/** Categorical, fixed order, validated (dataviz validate_palette, light, on white): export blue, import teal, domestic violet. */
const config = {
  EXPORT: { label: "Export", color: "#2a6fc9" },
  IMPORT: { label: "Import", color: "#13a08f" },
  DOMESTIC: { label: "Domestic", color: "#9a6bd6" },
} satisfies ChartConfig

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function monthLabel(key: string, withYear = false) {
  const [year, month] = key.split("-").map(Number)
  return withYear ? `${MONTHS[month - 1]} ${year}` : `${MONTHS[month - 1]} ${String(year).slice(2)}`
}

type Measure = "teu" | "shipments"
const MEASURES: { key: Measure; label: string }[] = [
  { key: "teu", label: "TEU" },
  { key: "shipments", label: "Shipments" },
]

/** Monthly volume over the last 12 months, stacked by shipment type. */
export function OverviewGrowthCard({ trend }: { trend: InsightsData["trend"] }) {
  const [measure, setMeasure] = useState<Measure>("teu")
  const rows = trend.map((point) => {
    const values = point[measure]
    return {
      month: point.month,
      label: monthLabel(point.month),
      ...values,
      total: SHIPMENT_TYPES.reduce((sum, type) => sum + values[type], 0),
    }
  })
  // Only show types that appear at all, so the legend never lists an empty series.
  const types = SHIPMENT_TYPES.filter((type) => rows.some((row) => row[type] > 0))
  const topType = types[types.length - 1]
  const hasData = rows.some((row) => row.total > 0)

  // Compare the last two complete months: a month still running would always look like a drop.
  const now = new Date()
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  const lastComplete = rows.length - (rows[rows.length - 1]?.month === thisMonth ? 2 : 1)
  const latest = rows[lastComplete]
  const before = rows[lastComplete - 1]
  const change = latest && before ? percentChange(latest.total, before.total) : null
  const unit = measure === "teu" ? "TEU" : "shipments"

  return (
    <OverviewCard
      title="Are we growing?"
      description="Monthly volume by booking date (when the shipment was created), last 12 months."
      action={
        <div role="group" aria-label="Measure" className="flex rounded-full bg-muted p-1">
          {MEASURES.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={measure === option.key}
              onClick={() => setMeasure(option.key)}
              className={cn(
                "rounded-full px-3 py-1 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                measure === option.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      }
    >
      {hasData ? (
        <>
          <ul className="mb-3 flex flex-wrap items-center gap-4" aria-label="Legend">
            {types.map((type) => (
              <li key={type} className="flex items-center gap-2 text-[13px] text-foreground">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: config[type].color }} aria-hidden />
                {config[type].label}
              </li>
            ))}
          </ul>
          <ChartContainer config={config} className="aspect-auto h-[260px] w-full lg:h-[300px]" aria-hidden>
            <BarChart data={rows} barCategoryGap="28%" margin={{ left: 0, right: 4, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                interval="preserveStartEnd"
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={40}
                allowDecimals={false}
                tickFormatter={(value: number) => formatCount(value)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              />
              <ChartTooltip
                cursor={{ fill: "var(--muted)", radius: 6 }}
                content={({ active, payload }) => {
                  const row = active ? (payload?.[0]?.payload as (typeof rows)[number] | undefined) : undefined
                  if (!row) return null
                  return (
                    <div className="grid min-w-[11rem] gap-1.5 rounded-xl border border-border bg-popover px-3 py-2.5 text-xs shadow-[0_12px_32px_rgba(var(--mli-ink-rgb),0.12)]">
                      <p className="font-medium text-foreground">
                        {monthLabel(row.month, true)} · {formatCount(row.total)} {unit}
                      </p>
                      {types.map((type) => (
                        <div key={type} className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <span className="size-2 rounded-full" style={{ backgroundColor: config[type].color }} />
                            {config[type].label}
                          </span>
                          <span className="font-medium tabular-nums text-foreground">{formatCount(row[type])}</span>
                        </div>
                      ))}
                    </div>
                  )
                }}
              />
              {types.map((type) => (
                <Bar isAnimationActive={false}
                  key={type}
                  dataKey={type}
                  stackId="volume"
                  fill={config[type].color}
                  stroke="var(--card)"
                  strokeWidth={2}
                  maxBarSize={24}
                  radius={type === topType ? [4, 4, 0, 0] : 0}
                />
              ))}
            </BarChart>
          </ChartContainer>
          {latest && before && change !== null ? (
            <p className="mt-3 text-[13px] text-muted-foreground">
              {monthLabel(latest.month, true)}: <span className="font-medium text-foreground">{formatCount(latest.total)} {unit}</span>,{" "}
              {change >= 0 ? "up" : "down"} {Math.abs(Math.round(change))}% on {monthLabel(before.month, true)}.
            </p>
          ) : null}
          <details className="mt-3 text-[13px]">
            <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Show as table</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[22rem] text-left tabular-nums">
                <caption className="sr-only">Monthly {unit} by shipment type</caption>
                <thead className="text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-1 pr-3 font-medium">Month</th>
                    {types.map((type) => (
                      <th key={type} scope="col" className="py-1 pr-3 text-right font-medium">{config[type].label}</th>
                    ))}
                    <th scope="col" className="py-1 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.month} className="border-t border-border">
                      <th scope="row" className="py-1 pr-3 font-normal text-foreground">{monthLabel(row.month, true)}</th>
                      {types.map((type: ShipmentType) => (
                        <td key={type} className="py-1 pr-3 text-right">{formatCount(row[type])}</td>
                      ))}
                      <td className="py-1 text-right font-medium">{formatCount(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <p className="py-16 text-center text-sm text-muted-foreground">No shipments in the last 12 months.</p>
      )}
    </OverviewCard>
  )
}
