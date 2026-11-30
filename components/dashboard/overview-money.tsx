"use client"

import Link from "next/link"
import { IconCash } from "@tabler/icons-react"

import type { BusinessData } from "@/app/dashboard/dashboard-types"
import { BusinessKpis } from "@/components/dashboard/business/business-kpis"
import { CashCard } from "@/components/dashboard/business/cash-card"
import { ProfitTrendCard } from "@/components/dashboard/business/profit-trend-card"
import { Button } from "@/components/ui/button"
import { usePermissions } from "@/hooks/use-permissions"

/** Profit, margin and cash once sales jobs carry costs and charges; until then, one prompt instead of a wall of zeros. */
export function OverviewMoney({ business }: { business: BusinessData }) {
  const { can } = usePermissions()
  const salesHref = can("SALES", "view") ? "/dashboard/sales" : undefined

  if (!business.hasFinancialData) {
    return (
      <section className="flex flex-col gap-4 rounded-2xl surface p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-foreground" aria-hidden>
          <IconCash className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-medium text-foreground">Profit and cash appear here once costs and charges are recorded on sales jobs</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Then you&apos;ll see revenue, gross profit, margin, profit per TEU, and who owes whom, by age.
          </p>
        </div>
        {salesHref ? (
          <Button asChild className="shrink-0">
            <Link href={salesHref}>Open sales jobs</Link>
          </Button>
        ) : null}
      </section>
    )
  }

  return (
    <div className="space-y-4 lg:space-y-5">
      <BusinessKpis
        data={business}
        links={{
          sales: salesHref,
          receivables: can("CUSTOMER_INVOICE", "view") ? "/dashboard/customer-invoices" : undefined,
          payables: can("VENDOR_INVOICE", "view") ? "/dashboard/vendor-invoices" : undefined,
        }}
      />
      {business.profit ? <ProfitTrendCard profit={business.profit} /> : null}
      {business.receivables || business.payables ? (
        <CashCard receivables={business.receivables} payables={business.payables} />
      ) : null}
    </div>
  )
}
