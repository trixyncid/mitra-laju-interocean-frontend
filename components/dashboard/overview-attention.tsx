"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import {
  IconAnchor,
  IconCalendarOff,
  IconChevronDown,
  IconCircleCheck,
  IconClockExclamation,
  IconContainerOff,
  IconFileOff,
  IconFileInvoice,
  IconHash,
  IconLinkOff,
  IconReceiptOff,
  IconShipOff,
  IconTrendingDown,
  IconUnlink,
} from "@tabler/icons-react"

import type { AttentionKey, AttentionShipment, BusinessData, InsightsData } from "@/app/dashboard/dashboard-types"
import { formatCount, formatIdrCompact, OverviewCard } from "@/components/dashboard/overview-card"
import type { AppliedTableFilters } from "@/components/data-table-toolbar"
import { RecordLink } from "@/components/record-link"
import { usePermissions } from "@/hooks/use-permissions"
import { filteredListHref } from "@/hooks/use-persisted-table-state"
import type { AppModule } from "@/lib/permissions"
import { cn } from "@/lib/utils"

type Item = {
  key: string
  icon: ReactNode
  title: string
  detail: string
  count: number
  amount?: string
  /** "money" costs us or delays cash; "work" is missing paperwork or follow-up. */
  tone: "money" | "work"
  href: string
  /** Opens the list already filtered to these rows (as far as its column filters can say). */
  filters?: Partial<AppliedTableFilters>
  /** What the list filter can't express, for the reader to finish by eye. */
  listHint?: string
  module: AppModule
  sample?: AttentionShipment[]
}

const plural = (count: number, one: string, many = `${one}s`) => `${formatCount(count)} ${count === 1 ? one : many}`

const SHIPMENTS = "/dashboard/shipments"

/** Shipment list filters, using the list's column-filter fields and values. */
const status = (value: "DRAFT" | "ONGOING" | "FINISHED", label: string) => ({ status: [{ value, label }] })
const BLANKS = [{ value: "blank", label: "(Blanks)" }]
const ONGOING = { columns: status("ONGOING", "Ongoing") }

/** Copy and destination for each operational item from `/dashboard/insights`. */
const OPERATIONAL: Record<AttentionKey, { icon: ReactNode; title: string; tone: Item["tone"]; detail: (count: number, a: InsightsData["attention"]) => string; filters?: Item["filters"]; listHint?: string }> = {
  notOnSalesJob: {
    icon: <IconLinkOff className="size-4" />,
    title: "Shipments not on a sales job",
    tone: "money",
    detail: (count, a) =>
      `${plural(a.finishedNotOnSalesJob, "finished shipment")} and ${plural(count - a.finishedNotOnSalesJob, "ongoing one")} can't be costed or billed yet.`,
    listHint: "Open each shipment and link it to a sales job.",
  },
  overdueArrivals: {
    icon: <IconAnchor className="size-4" />,
    title: "Past their ETA, still ongoing",
    tone: "work",
    detail: (count) => `${plural(count, "shipment")} should have arrived. Update the ETA or finish them.`,
    filters: { ...ONGOING, sort: { by: "eta", dir: "asc" } },
    listHint: "Oldest ETA first.",
  },
  staleDrafts: {
    icon: <IconClockExclamation className="size-4" />,
    title: "Drafts left open",
    tone: "work",
    detail: (count, a) => `${plural(count, "draft")} opened more than ${a.staleDraftDays} days ago. Confirm or delete them.`,
    filters: { columns: status("DRAFT", "Draft") },
  },
  missingEta: {
    icon: <IconCalendarOff className="size-4" />,
    title: "No ETA",
    tone: "work",
    detail: (count) => `${plural(count, "ongoing shipment")} without an arrival date, so delays can't be spotted.`,
    filters: { columns: { ...ONGOING.columns, eta: BLANKS } },
  },
  missingBooking: {
    icon: <IconHash className="size-4" />,
    title: "No booking number",
    tone: "work",
    detail: (count) => `${plural(count, "ongoing shipment")} missing the carrier booking reference.`,
    filters: ONGOING,
    listHint: "Look for an empty booking number.",
  },
  missingBl: {
    icon: <IconFileOff className="size-4" />,
    title: "No BL number",
    tone: "work",
    detail: (count) => `${plural(count, "ongoing shipment")} without a bill of lading number.`,
    filters: { columns: { ...ONGOING.columns, bl: BLANKS } },
  },
  noContainers: {
    icon: <IconContainerOff className="size-4" />,
    title: "No containers",
    tone: "work",
    detail: (count) => `${plural(count, "ongoing shipment")} with no container, so their TEU is missing from every figure here.`,
    filters: ONGOING,
    listHint: "Look for an empty Containers column.",
  },
  noDocuments: {
    icon: <IconFileOff className="size-4" />,
    title: "No documents",
    tone: "work",
    detail: (count) => `${plural(count, "ongoing shipment")} with nothing uploaded (BL, invoice, packing list).`,
    filters: ONGOING,
    listHint: "Documents show on each shipment.",
  },
}

function moneyItems(business: BusinessData): Item[] {
  const items: Item[] = []
  const a = business.attention
  const overdueReceivables = business.receivables?.aging.filter((bucket) => bucket.key !== "0-30") ?? []
  const overdueIn = overdueReceivables.reduce((sum, bucket) => sum + bucket.invoices, 0)
  const overduePayables = business.payables?.aging.filter((bucket) => bucket.key !== "0-30") ?? []
  const overdueOut = overduePayables.reduce((sum, bucket) => sum + bucket.invoices, 0)
  const sumAmount = (buckets: { amount: string }[]) => String(buckets.reduce((sum, bucket) => sum + Number(bucket.amount), 0))
  const health = business.profit?.health.counts
  const weakJobs = (health?.loss ?? 0) + (health?.thin ?? 0)

  if (overdueIn) {
    items.push({
      key: "overdue-receivables",
      icon: <IconClockExclamation className="size-4" />,
      title: "Customers paying late",
      detail: `${plural(overdueIn, "invoice")} unpaid for more than 30 days.`,
      count: overdueIn,
      amount: sumAmount(overdueReceivables),
      tone: "money",
      href: "/dashboard/customer-invoices",
      listHint: "Filter Status = Unpaid.",
      module: "CUSTOMER_INVOICE",
    })
  }
  if (a.readyToBill?.count) {
    items.push({
      key: "ready-to-bill",
      icon: <IconFileInvoice className="size-4" />,
      title: "Charges not invoiced yet",
      detail: `${plural(a.readyToBill.count, "selling")} on sales jobs but on no customer invoice.`,
      count: a.readyToBill.count,
      amount: a.readyToBill.amount,
      tone: "money",
      href: "/dashboard/customer-invoices",
      module: "CUSTOMER_INVOICE",
    })
  }
  if (a.costsNotCharged?.count) {
    items.push({
      key: "not-charged",
      icon: <IconReceiptOff className="size-4" />,
      title: "Costs the customer isn't paying for",
      detail: `${plural(a.costsNotCharged.count, "cost")} in sales jobs not passed on in any selling.`,
      count: a.costsNotCharged.count,
      amount: a.costsNotCharged.amount,
      tone: "money",
      href: "/dashboard/sales",
      module: "SALES",
    })
  }
  if (weakJobs) {
    items.push({
      key: "weak-jobs",
      icon: <IconTrendingDown className="size-4" />,
      title: "Jobs losing money or on thin margin",
      detail: `${plural(health?.loss ?? 0, "job")} at a loss, ${formatCount(health?.thin ?? 0)} under 10% margin this timeframe.`,
      count: weakJobs,
      tone: "money",
      href: "/dashboard/sales",
      module: "SALES",
    })
  }
  if (a.finishedNotInvoiced) {
    items.push({
      key: "finished-not-invoiced",
      icon: <IconShipOff className="size-4" />,
      title: "Finished but not invoiced",
      detail: `${plural(a.finishedNotInvoiced, "finished shipment")} with no customer invoice.`,
      count: a.finishedNotInvoiced,
      tone: "money",
      href: SHIPMENTS,
      filters: { columns: status("FINISHED", "Finished") },
      listHint: "Look for “No invoice yet” under Sales.",
      module: "SHIPMENT",
    })
  }
  if (overdueOut) {
    items.push({
      key: "overdue-payables",
      icon: <IconClockExclamation className="size-4" />,
      title: "Vendor bills unpaid over 30 days",
      detail: `${plural(overdueOut, "vendor invoice")} waiting more than 30 days.`,
      count: overdueOut,
      amount: sumAmount(overduePayables),
      tone: "money",
      href: "/dashboard/vendor-invoices",
      listHint: "Filter Status = Unpaid.",
      module: "VENDOR_INVOICE",
    })
  }
  if (a.costsWithoutVendorBill?.count) {
    items.push({
      key: "no-vendor-bill",
      icon: <IconUnlink className="size-4" />,
      title: "Costs with no vendor bill",
      detail: `${plural(a.costsWithoutVendorBill.count, "cost")} not matched to a vendor invoice line yet.`,
      count: a.costsWithoutVendorBill.count,
      amount: a.costsWithoutVendorBill.amount,
      tone: "work",
      href: "/dashboard/costings",
      module: "COSTING",
    })
  }
  if (a.unmatchedVendorLines?.lines) {
    items.push({
      key: "unmatched",
      icon: <IconUnlink className="size-4" />,
      title: "Vendor bills without a costing",
      detail: `${plural(a.unmatchedVendorLines.lines, "vendor invoice line")} not matched to any cost.`,
      count: a.unmatchedVendorLines.lines,
      amount: a.unmatchedVendorLines.amount,
      tone: "work",
      href: "/dashboard/vendor-invoices",
      module: "VENDOR_INVOICE",
    })
  }
  const loose = (a.looseCostings ?? 0) + (a.looseSellings ?? 0)
  if (loose) {
    items.push({
      key: "loose",
      icon: <IconLinkOff className="size-4" />,
      title: "Costs or charges outside any sales job",
      detail: `${plural(a.looseCostings ?? 0, "costing")} and ${plural(a.looseSellings ?? 0, "selling")} waiting to be linked.`,
      count: loose,
      tone: "work",
      href: "/dashboard/sales",
      module: "SALES",
    })
  }
  return items
}

const PAPERWORK: AttentionKey[] = ["missingEta", "missingBooking", "missingBl", "noContainers", "noDocuments"]

function AttentionRow({ item, canOpen }: { item: Item; canOpen: boolean }) {
  const head = (
    <>
      <span
        className={cn(
          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
          item.tone === "money"
            ? "bg-[var(--mli-warning-container)] text-[var(--mli-on-warning-container)]"
            : "bg-muted text-muted-foreground"
        )}
        aria-hidden
      >
        {item.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium text-foreground">{item.title}</span>
          <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
            {item.amount ? formatIdrCompact(item.amount) : formatCount(item.count)}
          </span>
        </span>
        <span className="mt-0.5 block text-[13px] text-muted-foreground">{item.detail}</span>
      </span>
    </>
  )

  if (!canOpen) return <div className="flex items-start gap-3 px-2 py-2.5">{head}</div>

  return (
    <details className="group rounded-xl open:bg-muted/50">
      <summary className="flex cursor-pointer list-none items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
        {head}
        <IconChevronDown className="mt-2 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-2 px-2 pb-3 pl-13">
        {item.sample?.length ? (
          <ul className="flex flex-col gap-1" aria-label={`Oldest ${item.title.toLowerCase()}`}>
            {item.sample.map((shipment) => (
              <li key={shipment.id}>
                <RecordLink
                  module="SHIPMENT"
                  href={`${SHIPMENTS}/${shipment.id}`}
                  view={{ type: "shipment", id: shipment.id, title: shipment.reference }}
                  className="flex items-baseline gap-2 rounded-md text-[13px] hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  <span className="font-medium text-foreground">{shipment.reference}</span>
                  <span className="truncate text-muted-foreground">{shipment.customerName}</span>
                </RecordLink>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-[13px] text-muted-foreground">
          {item.sample?.length && item.count > item.sample.length ? `Oldest ${item.sample.length} shown. ` : null}
          <Link
            href={item.filters ? filteredListHref(item.href, item.filters) : item.href}
            className="font-medium text-primary hover:underline"
          >
            {item.filters ? "Open the filtered list" : "Open the list"}
          </Link>
          {item.listHint ? <> · {item.listHint}</> : null}
        </p>
      </div>
    </details>
  )
}

function Group({ title, items }: { title: string; items: Item[] }) {
  const { canView } = usePermissions()
  if (!items.length) return null
  return (
    <div className="min-w-0">
      <h3 className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</h3>
      <ul className="-mx-2 flex flex-col">
        {items.map((item) => (
          <li key={item.key}>
            <AttentionRow item={item} canOpen={canView(item.module)} />
          </li>
        ))}
      </ul>
    </div>
  )
}

/** What someone should act on today: money first, then missing paperwork. Live, not tied to the timeframe. */
export function OverviewAttention({ attention, business }: { attention: InsightsData["attention"]; business?: BusinessData | null }) {
  const operational = (key: AttentionKey): Item | null => {
    const entry = attention.items.find((item) => item.key === key)
    if (!entry?.count) return null
    const copy = OPERATIONAL[key]
    return {
      key,
      icon: copy.icon,
      title: copy.title,
      detail: copy.detail(entry.count, attention),
      count: entry.count,
      tone: copy.tone,
      href: SHIPMENTS,
      filters: copy.filters,
      listHint: copy.listHint,
      module: "SHIPMENT",
      sample: entry.sample,
    }
  }
  const present = (items: (Item | null)[]) => items.filter((item): item is Item => item !== null)

  const followUp = present([
    ...(business?.hasFinancialData ? moneyItems(business) : []),
    operational("notOnSalesJob"),
    operational("overdueArrivals"),
    operational("staleDrafts"),
  ])
  const paperwork = present(PAPERWORK.map(operational))
  const empty = !followUp.length && !paperwork.length

  return (
    <OverviewCard
      title="Needs attention"
      description={
        empty
          ? "Nothing is waiting on anyone right now."
          : "Work that holds up billing or leaves gaps in the records. Live, not tied to the timeframe. Open a row to see the oldest ones."
      }
    >
      {empty ? (
        <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-[var(--mli-success-container)] text-[var(--mli-on-success-container)]">
            <IconCircleCheck className="size-6" aria-hidden />
          </span>
          <p className="text-sm text-muted-foreground">Every shipment is on a sales job and has its paperwork.</p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-8">
          <Group title="Billing and follow-up" items={followUp} />
          <Group title="Missing on ongoing shipments" items={paperwork} />
        </div>
      )}
    </OverviewCard>
  )
}
