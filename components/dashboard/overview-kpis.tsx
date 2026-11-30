"use client"

import type { InsightsData, VolumeTotals } from "@/app/dashboard/dashboard-types"
import { DeltaBadge, formatCount, percentChange } from "@/components/dashboard/overview-card"

const TILES: { key: keyof VolumeTotals; label: string; note?: string }[] = [
  { key: "shipments", label: "Shipments" },
  { key: "teu", label: "TEU", note: "20′ = 1, 40′/45′ = 2" },
  { key: "containers", label: "Containers" },
  { key: "customers", label: "Customers who shipped" },
]

/** Volume this timeframe against the equally long one before it. */
export function OverviewKpis({ headline }: { headline: InsightsData["headline"] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5 xl:grid-cols-4">
      {TILES.map(({ key, label, note }) => {
        const value = headline.current[key]
        const previous = headline.previous[key]
        return (
          <div key={key} className="flex min-w-0 flex-col rounded-2xl surface p-4 sm:p-5">
            <dt className="text-[13px] text-muted-foreground sm:text-sm">{label}</dt>
            <dd className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className="text-[26px] font-medium leading-none tracking-[-0.03em] text-foreground sm:text-[32px]">
                {formatCount(value)}
              </span>
              <DeltaBadge value={percentChange(value, previous)} />
            </dd>
            <dd className="mt-2 text-xs text-muted-foreground sm:text-[13px]">
              vs {formatCount(previous)} the period before{note ? ` · ${note}` : ""}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
