"use client"

import Link from "next/link"
import { format, subDays } from "date-fns"
import { useMemo, useState } from "react"
import { IconPlus } from "@tabler/icons-react"

import { DashboardShipmentsByVoyage } from "@/components/dashboard/dashboard-shipments-by-voyage"
import { OverviewAttention } from "@/components/dashboard/overview-attention"
import { AtRiskCustomersCard, NewCustomersCard, TopCustomersCard } from "@/components/dashboard/overview-customers"
import { OverviewGrowthCard } from "@/components/dashboard/overview-growth-card"
import { OverviewKpis } from "@/components/dashboard/overview-kpis"
import { PartnersCard, RoutesCard } from "@/components/dashboard/overview-lanes"
import { OverviewMoney } from "@/components/dashboard/overview-money"
import ErrorPage from "@/components/error-page"
import { DashboardPage, DashboardPageHeader } from "@/components/layout/dashboard-page"
import DashboardSkeleton from "@/components/loading/dashboard-skeleton"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DateRangePicker, type TableDateRange } from "@/components/ui/date-range-picker"
import { useBusinessOverview, useDashboardInsights } from "@/hooks/use-dashboard"
import { usePermissions } from "@/hooks/use-permissions"
import { BUSINESS_OVERVIEW_ENABLED } from "@/lib/feature-flags"
import { cn } from "@/lib/utils"

const ISO = "yyyy-MM-dd"

function getDefaultDashboardDateRange(): TableDateRange {
  const end = new Date()
  return { from: format(subDays(end, 30), ISO), to: format(end, ISO) }
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 lg:space-y-4">
      <div className="pt-2">
        <h2 className="text-xl font-medium tracking-[-0.02em] text-foreground">{title}</h2>
        <p className="text-[13px] text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

export default function DashboardHomePage() {
  const defaultDateRange = useMemo(() => getDefaultDashboardDateRange(), [])
  const [dateRange, setDateRange] = useState<TableDateRange>(defaultDateRange)
  const { can } = usePermissions()

  const queryParams = useMemo(
    () => ({ startDate: dateRange.from, endDate: dateRange.to }),
    [dateRange.from, dateRange.to]
  )

  const { data, isLoading, isPlaceholderData, error } = useDashboardInsights(queryParams)
  const business = useBusinessOverview(queryParams, BUSINESS_OVERVIEW_ENABLED)

  if (error) {
    return (
      <ErrorPage
        title="Failed to load dashboard"
        message={error.message || "Could not fetch analytics. Please try again."}
      />
    )
  }

  return (
    <DashboardPage>
      <DashboardPageHeader
        title="Overview"
        description="How the business is doing against the period before, and what to fix today."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <DateRangePicker
              layout="timeframe"
              label="Timeframe"
              value={dateRange}
              showAllOption={false}
              onChange={(next) => setDateRange(next.from || next.to ? next : defaultDateRange)}
            />
            {can("SHIPMENT", "create") ? (
              <Button asChild>
                <Link href="/dashboard/shipments/new">
                  <IconPlus />
                  New shipment
                </Link>
              </Button>
            ) : null}
          </div>
        }
      />

      {isLoading || !data ? (
        <DashboardSkeleton />
      ) : (
        // Keep the last timeframe on screen, dimmed, while the next one loads.
        <div className={cn("min-w-0 space-y-6 transition-opacity lg:space-y-8", isPlaceholderData && "opacity-60")} aria-busy={isPlaceholderData}>
          <OverviewAttention attention={data.attention} business={business.data} />

          <Section title="Volume" description="This timeframe against the equally long period just before it.">
            <OverviewKpis headline={data.headline} />
          </Section>

          <Section title="Growth" description="Is volume trending up month over month, and in which trade?">
            <OverviewGrowthCard trend={data.trend} />
          </Section>

          <Section title="Customers" description="Who the business depends on, who is new, and who has gone quiet.">
            <div className="grid gap-4 lg:gap-5 xl:grid-cols-12">
              <div className="xl:col-span-7">
                <TopCustomersCard customers={data.customers} />
              </div>
              <div className="flex flex-col gap-4 lg:gap-5 xl:col-span-5">
                <AtRiskCustomersCard atRisk={data.customers.atRisk} />
                <NewCustomersCard newCustomers={data.customers.newCustomers} />
              </div>
            </div>
          </Section>

          <Section title="Lanes and partners" description="Where the cargo goes and which vendors carry it.">
            <div className="grid gap-4 lg:gap-5 xl:grid-cols-12">
              <div className="xl:col-span-7">
                <RoutesCard lanes={data.lanes} />
              </div>
              <div className="xl:col-span-5">
                <PartnersCard partners={data.partners} />
              </div>
            </div>
          </Section>

          {BUSINESS_OVERVIEW_ENABLED ? (
            <Section title="Money" description="Profit from sales jobs opened in this timeframe, and money still owed both ways.">
              {business.data ? (
                <OverviewMoney business={business.data} />
              ) : business.isLoading ? (
                <Skeleton className="h-28 rounded-2xl" />
              ) : null}
            </Section>
          ) : null}

          {/* Live operations view, not tied to the timeframe; it carries its own title. */}
          <DashboardShipmentsByVoyage />
        </div>
      )}
    </DashboardPage>
  )
}
