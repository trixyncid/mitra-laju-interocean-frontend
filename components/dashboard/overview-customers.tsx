"use client"

import { format } from "date-fns"
import { IconAlertTriangle } from "@tabler/icons-react"

import type { InsightsData } from "@/app/dashboard/dashboard-types"
import { formatCount, formatPercent, OverviewCard, ShareBar } from "@/components/dashboard/overview-card"
import { EntityLink } from "@/components/shipments/entity-link"
import { cn } from "@/lib/utils"

/** Above these shares one customer (or the top five) carries too much of the business. */
const TOP1_RISK = 30
const TOP5_RISK = 75

/** Timestamps (not calendar days), shown in the viewer's time zone. */
const formatDay = (iso: string) => format(new Date(iso), "d MMM yyyy")


function Concentration({ label, share, risky }: { label: string; share: number; risky: boolean }) {
  return (
    <div className={cn("rounded-xl px-3 py-2.5", risky ? "bg-[var(--mli-warning-container)]" : "bg-muted/60")}>
      <dt className={cn("flex items-center gap-1.5 text-[13px]", risky ? "text-[var(--mli-on-warning-container)]" : "text-muted-foreground")}>
        {risky ? <IconAlertTriangle className="size-3.5" aria-hidden /> : null}
        {label}
      </dt>
      <dd className="mt-0.5 text-xl font-medium text-foreground">
        {formatPercent(share)}
        {risky ? <span className="sr-only"> (high)</span> : null}
      </dd>
    </div>
  )
}

export function TopCustomersCard({ customers }: { customers: InsightsData["customers"] }) {
  const top1Risky = customers.top1Share >= TOP1_RISK
  const top5Risky = customers.top5Share >= TOP5_RISK
  const leader = customers.top[0]

  return (
    <OverviewCard
      className="h-full"
      title="Who brings the volume"
      description="Customers by TEU this timeframe. A business that leans on one or two customers is fragile."
    >
      {customers.top.length ? (
        <>
          <dl className="mb-4 grid grid-cols-2 gap-3">
            <Concentration label="Biggest customer's share" share={customers.top1Share} risky={top1Risky} />
            <Concentration label="Top 5 customers' share" share={customers.top5Share} risky={top5Risky} />
          </dl>
          {top1Risky && leader ? (
            <p className="mb-4 text-[13px] text-muted-foreground">
              {leader.customerName} alone is {formatPercent(leader.share)} of TEU. Growing the next customers lowers that risk.
            </p>
          ) : null}
          <ol className="flex flex-col gap-3">
            {customers.top.map((customer) => {
              const change = customer.teu - customer.previousTeu
              return (
                <li key={customer.customerId} className="min-w-0">
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                    <EntityLink type="customer" id={customer.customerId} className="truncate font-medium text-foreground hover:underline">
                      {customer.customerName}
                    </EntityLink>
                    <span className="shrink-0 tabular-nums text-foreground">
                      {formatCount(customer.teu)} TEU <span className="text-muted-foreground">· {formatPercent(customer.share)}</span>
                    </span>
                  </div>
                  <ShareBar share={customer.share} />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatCount(customer.shipments)} shipment{customer.shipments === 1 ? "" : "s"} ·{" "}
                    {customer.previousTeu === 0
                      ? "nothing the period before"
                      : `${change >= 0 ? "+" : "−"}${formatCount(Math.abs(change))} TEU vs the period before`}
                  </p>
                </li>
              )
            })}
          </ol>
        </>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">No shipments in this timeframe.</p>
      )}
    </OverviewCard>
  )
}

export function AtRiskCustomersCard({ atRisk }: { atRisk: InsightsData["customers"]["atRisk"] }) {
  return (
    <OverviewCard
      title="Regular customers gone quiet"
      description="Shipped at least 3 times in the past year, but nothing for 30+ days (or twice their usual gap). Worth a call. As of today."
    >
      {atRisk.items.length ? (
        <ul className="flex flex-col divide-y divide-border">
          {atRisk.items.map((customer) => (
            <li key={customer.customerId} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <EntityLink type="customer" id={customer.customerId} className="block truncate text-sm font-medium text-foreground hover:underline">
                  {customer.customerName}
                </EntityLink>
                <p className="text-xs text-muted-foreground">
                  {formatCount(customer.shipmentsInYear)} shipments this year, usually every {formatCount(customer.usualGapDays)} day
                  {customer.usualGapDays === 1 ? "" : "s"}
                </p>
              </div>
              <p className="shrink-0 text-right text-sm tabular-nums text-foreground">
                {formatCount(customer.daysSince)} days
                <span className="block text-xs text-muted-foreground">since {formatDay(customer.lastShipmentAt)}</span>
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">Every regular customer has shipped recently.</p>
      )}
      {atRisk.count > atRisk.items.length ? (
        <p className="mt-3 text-xs text-muted-foreground">
          And {formatCount(atRisk.count - atRisk.items.length)} more. Showing the most regular first.
        </p>
      ) : null}
    </OverviewCard>
  )
}

export function NewCustomersCard({ newCustomers }: { newCustomers: InsightsData["customers"]["newCustomers"] }) {
  return (
    <OverviewCard
      title={`New customers: ${formatCount(newCustomers.count)}`}
      description="First-ever shipment in this timeframe. Are we winning new business?"
    >
      {newCustomers.items.length ? (
        <ul className="flex flex-col divide-y divide-border">
          {newCustomers.items.map((customer) => (
            <li key={customer.customerId} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <EntityLink type="customer" id={customer.customerId} className="block truncate text-sm font-medium text-foreground hover:underline">
                  {customer.customerName}
                </EntityLink>
                <p className="text-xs text-muted-foreground">First shipment {formatDay(customer.firstShipmentAt)}</p>
              </div>
              <p className="shrink-0 text-sm tabular-nums text-foreground">
                {formatCount(customer.teu)} TEU
                <span className="block text-right text-xs text-muted-foreground">
                  {formatCount(customer.shipments)} shipment{customer.shipments === 1 ? "" : "s"}
                </span>
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">No new customers in this timeframe.</p>
      )}
      {newCustomers.count > newCustomers.items.length ? (
        <p className="mt-3 text-xs text-muted-foreground">
          And {formatCount(newCustomers.count - newCustomers.items.length)} more, smaller ones.
        </p>
      ) : null}
    </OverviewCard>
  )
}
