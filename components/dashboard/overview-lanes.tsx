"use client"

import { EntityLink } from "@/components/shipments/entity-link"
import { IconAlertTriangle, IconArrowRight } from "@tabler/icons-react"

import type { InsightsData } from "@/app/dashboard/dashboard-types"
import { formatCount, formatPercent, OverviewCard, ShareBar } from "@/components/dashboard/overview-card"

/** One vendor carrying at least this share of a service is a dependency worth a backup. */
const VENDOR_RISK = 50

export function RoutesCard({ lanes }: { lanes: InsightsData["lanes"] }) {
  const { routes, markets } = lanes
  return (
    <OverviewCard
      className="h-full"
      title="Where the volume goes"
      description="Busiest routes and overseas markets by TEU this timeframe. Where to look for rates and agents."
    >
      {routes.length ? (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="min-w-0">
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Top routes</h3>
            <ol className="flex flex-col gap-3">
              {routes.map((route, index) => (
                <li key={index} className="min-w-0">
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-1 font-medium text-foreground">
                      <span className="truncate">{route.from ?? "Port not set"}</span>
                      <IconArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-label="to" />
                      <span className="truncate">{route.to ?? "Port not set"}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-foreground">{formatCount(route.teu)} TEU</span>
                  </div>
                  <ShareBar share={route.share} />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatPercent(route.share)} of TEU · {formatCount(route.shipments)} shipment{route.shipments === 1 ? "" : "s"}
                  </p>
                </li>
              ))}
            </ol>
          </div>
          <div className="min-w-0">
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Overseas markets · {formatCount(markets.countries)} countr{markets.countries === 1 ? "y" : "ies"}
            </h3>
            {markets.items.length ? (
              <ol className="flex flex-col gap-3">
                {markets.items.map((market) => (
                  <li key={market.country} className="min-w-0">
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-foreground">{market.country}</span>
                      <span className="shrink-0 tabular-nums text-foreground">{formatCount(market.teu)} TEU</span>
                    </div>
                    <ShareBar share={market.share} />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatPercent(market.share)} of export + import TEU
                      {market.exportTeu && market.importTeu
                        ? ` · ${formatCount(market.exportTeu)} out, ${formatCount(market.importTeu)} in`
                        : market.importTeu
                          ? " · import"
                          : " · export"}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">No export or import shipments in this timeframe.</p>
            )}
          </div>
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">No shipments in this timeframe.</p>
      )}
    </OverviewCard>
  )
}

export function PartnersCard({ partners }: { partners: InsightsData["partners"] }) {
  return (
    <OverviewCard
      className="h-full"
      title="Who we depend on"
      description="Share of shipments per vendor for each service this timeframe. One vendor doing most of the work is a risk when they raise rates or lose space."
    >
      {partners.length ? (
        <div className="flex flex-col gap-6">
          {partners.map((service) => {
            const risky = service.topShare >= VENDOR_RISK && service.vendorCount > 0
            return (
              <section key={service.serviceCode} className="min-w-0">
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-medium text-foreground">{service.serviceName}</h3>
                  <span className="text-xs text-muted-foreground">
                    {formatCount(service.vendorCount)} vendor{service.vendorCount === 1 ? "" : "s"} · {formatCount(service.total)} shipments
                  </span>
                </div>
                {risky ? (
                  <p className="mb-2 flex items-center gap-1.5 text-[13px] text-[var(--mli-on-warning-container)]">
                    <IconAlertTriangle className="size-3.5 shrink-0" aria-hidden />
                    {service.vendors[0]?.vendorName} handles {formatPercent(service.topShare)} of {service.serviceName.toLowerCase()}.
                  </p>
                ) : null}
                <ol className="flex flex-col gap-2">
                  {service.vendors.map((vendor) => (
                    <li key={vendor.vendorId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
                      <EntityLink type="vendor" id={vendor.vendorId} className="truncate text-foreground">
                        {vendor.vendorName}
                      </EntityLink>
                      <span className="tabular-nums text-foreground">
                        {formatPercent(vendor.share)} <span className="text-muted-foreground">· {formatCount(vendor.shipments)}</span>
                      </span>
                      <ShareBar share={vendor.share} className="col-span-2 h-1.5" />
                    </li>
                  ))}
                </ol>
                {service.otherShipments || service.unassigned ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {[
                      service.otherShipments ? `${formatCount(service.otherShipments)} more with ${formatCount(service.vendorCount - service.vendors.length)} smaller vendors` : null,
                      service.unassigned ? `${formatCount(service.unassigned)} with no vendor recorded` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
              </section>
            )
          })}
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">No services recorded on shipments in this timeframe.</p>
      )}
    </OverviewCard>
  )
}
