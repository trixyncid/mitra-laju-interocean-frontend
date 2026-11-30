"use client"

import { RecordLink } from "@/components/record-link"
import { EntityLink } from "@/components/shipments/entity-link"
import { vesselLabel } from "@/lib/shipment-reference"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { IconArrowRight, IconShip } from "@tabler/icons-react"

import type {
  DashboardVoyageGroup,
  VoyageStatus,
} from "@/app/dashboard/dashboard-types"
import { ShipmentQuickAddLink } from "@/components/shipments/shipment-grouping"
import { ContainerSummaryTags } from "@/components/ui/container-summary-tags"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ShipmentTypeTag } from "@/components/ui/shipment-type-tag"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDashboardShipmentsByVoyage } from "@/hooks/use-dashboard-shipments-by-voyage"
import {
  usePersistedDashboardVoyageFilters,
  type DashboardShipmentTypeFilter,
} from "@/hooks/use-persisted-dashboard-voyage-filters"
import { usePermissions } from "@/hooks/use-permissions"
import {
  brandLink,
  brandText,
  glassPanel,
  glassTabsTrigger,
  secondaryText,
  tableCellClass,
  tableHeaderCell,
  tableHeaderRow,
  tableRowClass,
  tableShell,
} from "@/lib/design"
import { formatCalendarDate } from "@/lib/date-input"
import type { ShipmentType } from "@/lib/permissions"
import { formatShipmentType, SHIPMENT_TYPE_OPTIONS } from "@/lib/shipment-types"
import { cn } from "@/lib/utils"

const VOYAGE_STATUS_OPTIONS: {
  value: VoyageStatus
  label: string
  description: string
  empty: string
}[] = [
  {
    value: "draft",
    label: "Draft",
    description: "Draft shipments linked to a vessel voyage.",
    empty: "No draft vessel voyages found.",
  },
  {
    value: "backup",
    label: "Backup",
    description: "Backup shipments linked to a vessel voyage.",
    empty: "No backup vessel voyages found.",
  },
  {
    value: "ongoing",
    label: "Ongoing",
    description: "Ongoing shipments linked to a vessel voyage.",
    empty: "No ongoing vessel voyages right now.",
  },
  {
    value: "finished",
    label: "Finished",
    description: "Completed shipments linked to a vessel voyage.",
    empty: "No finished vessel voyages found.",
  },
]

const TYPE_CHIP_IDLE =
  "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"

const TYPE_CHIP_ACTIVE: Record<DashboardShipmentTypeFilter, string> = {
  all: "border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
  EXPORT:
    "border-[var(--mli-export-container)]/50 bg-[var(--mli-export-container)] text-[var(--mli-on-export-container)] hover:bg-[var(--mli-export-container)] hover:text-[var(--mli-on-export-container)]",
  IMPORT:
    "border-[var(--mli-import-container)]/50 bg-[var(--mli-import-container)] text-[var(--mli-on-import-container)] hover:bg-[var(--mli-import-container)] hover:text-[var(--mli-on-import-container)]",
  DOMESTIC:
    "border-[var(--mli-domestic-container)]/50 bg-[var(--mli-domestic-container)] text-[var(--mli-on-domestic-container)] hover:bg-[var(--mli-domestic-container)] hover:text-[var(--mli-on-domestic-container)]",
}

function formatDateTime(value: string | null) {
  return formatCalendarDate(value, "—")
}

function displayValue(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : "—"
}

function LabeledStack({
  items,
  labelClassName,
}: {
  items: { label: string; value: string | null | undefined }[]
  labelClassName?: string
}) {
  return (
    <div className="flex min-w-0 max-w-[16rem] flex-col gap-0.5">
      {items.map((item, index) => (
        <div key={`${item.label}-${index}`} className="flex min-w-0 items-baseline gap-1.5">
          <span
            className={cn(
              "w-14 shrink-0 truncate text-[10px] font-medium tracking-wide text-muted-foreground uppercase",
              labelClassName
            )}
            title={item.label}
          >
            {item.label}
          </span>
          <span className={cn(secondaryText, "truncate")} title={displayValue(item.value)}>
            {displayValue(item.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

function RouteCell({
  departure,
  destination,
}: {
  departure: string | null
  destination: string | null
}) {
  if (!departure && !destination) {
    return <span className="text-muted-foreground" aria-label="Not set">—</span>
  }

  return (
    <span className={cn(secondaryText, "flex flex-row items-center gap-x-1")}>
      {departure ?? "—"}
      <IconArrowRight className="size-4 shrink-0" />
      {destination ?? "—"}
    </span>
  )
}

function CustomerCell({
  name,
  code,
  shipper,
  type,
}: {
  name: string
  code: string
  shipper: string | null
  type: string
}) {
  const customer = name ? `${name} (${code})` : "—"

  return (
    <div className="flex min-w-0 max-w-[18rem] flex-col gap-0.5">
      <span className={cn(secondaryText, "inline-flex min-w-0 items-center gap-1.5")}>
        <span className="truncate">{customer}</span>
        {type ? (
          <ShipmentTypeTag type={type} className="shrink-0 px-2 py-0.5 text-xs" />
        ) : null}
      </span>
      <span className="truncate text-xs text-muted-foreground">
        {displayValue(shipper)}
      </span>
    </div>
  )
}

function OrderCell({
  id,
  reference,
  canReadShipments,
}: {
  id: string
  reference: string
  canReadShipments: boolean
}) {
  const label: ReactNode = canReadShipments ? (
    <RecordLink module="SHIPMENT" href={`/dashboard/shipments/${id}`} view={{ type: "shipment", id }} className={brandLink}>
      {reference}
    </RecordLink>
  ) : (
    reference
  )

  return <div className="font-semibold text-foreground">{label}</div>
}

function shipmentTypeFilterOptions(allowed: ShipmentType[] | "all") {
  const typeOptions =
    allowed === "all"
      ? SHIPMENT_TYPE_OPTIONS
      : SHIPMENT_TYPE_OPTIONS.filter((option) => allowed.includes(option.value))

  return [{ value: "all" as const, label: "All" }, ...typeOptions]
}

function filterVoyagesByShipmentType(
  voyages: DashboardVoyageGroup[] | undefined,
  shipmentType: DashboardShipmentTypeFilter
) {
  if (!voyages) return voyages
  if (shipmentType === "all") return voyages

  return voyages
    .map((voyage) => ({
      ...voyage,
      shipments: voyage.shipments.filter(
        (shipment) => shipment.shipmentType === shipmentType
      ),
    }))
    .filter((voyage) => voyage.shipments.length > 0)
}

function countShipmentsByType(voyages: DashboardVoyageGroup[] | undefined) {
  const counts: Record<DashboardShipmentTypeFilter, number> = {
    all: 0,
    EXPORT: 0,
    IMPORT: 0,
    DOMESTIC: 0,
  }

  if (!voyages) return counts

  for (const voyage of voyages) {
    for (const shipment of voyage.shipments) {
      counts.all += 1
      if (
        shipment.shipmentType === "EXPORT" ||
        shipment.shipmentType === "IMPORT" ||
        shipment.shipmentType === "DOMESTIC"
      ) {
        counts[shipment.shipmentType] += 1
      }
    }
  }

  return counts
}

function summarizeVoyages(voyages: DashboardVoyageGroup[] | undefined) {
  if (!voyages?.length) {
    return { voyageCount: 0, shipmentCount: 0 }
  }

  return {
    voyageCount: voyages.length,
    shipmentCount: voyages.reduce(
      (total, voyage) => total + voyage.shipments.length,
      0
    ),
  }
}

function TypeFilterChip({
  active,
  label,
  count,
  tone,
  onClick,
  ariaLabel,
}: {
  active: boolean
  label: string
  count?: number
  tone: DashboardShipmentTypeFilter
  onClick: () => void
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-[color,background-color,border-color,box-shadow] duration-150",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
        active ? TYPE_CHIP_ACTIVE[tone] : TYPE_CHIP_IDLE
      )}
    >
      <span>{label}</span>
      {typeof count === "number" ? (
        <span
          className={cn(
            "rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums",
            active ? "bg-current/15 text-inherit" : "bg-muted text-muted-foreground"
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  )
}

const VOYAGE_PREVIEW = 5

export function DashboardShipmentsByVoyage() {
  const [showAllVoyages, setShowAllVoyages] = useState(false)
  const {
    voyageStatus,
    shipmentType,
    setVoyageStatus,
    setShipmentType,
    isRestored,
  } = usePersistedDashboardVoyageFilters()
  const { canRead, allowedShipmentTypes } = usePermissions()
  const canReadShipments = canRead("shipments")
  const { data, isLoading, error } = useDashboardShipmentsByVoyage(
    voyageStatus,
    { enabled: isRestored }
  )
  const typeOptions = useMemo(
    () => shipmentTypeFilterOptions(allowedShipmentTypes),
    [allowedShipmentTypes]
  )
  const showTypeFilter = typeOptions.length > 2
  const typeCounts = useMemo(() => countShipmentsByType(data), [data])
  const filteredData = useMemo(
    () => filterVoyagesByShipmentType(data, shipmentType),
    [data, shipmentType]
  )
  const selectedStatus = VOYAGE_STATUS_OPTIONS.find(
    (option) => option.value === voyageStatus
  )
  const typeLabel =
    shipmentType === "all" ? null : formatShipmentType(shipmentType)
  const { voyageCount, shipmentCount } = summarizeVoyages(filteredData)

  useEffect(() => {
    if (!isRestored) return
    if (shipmentType === "all") return
    if (allowedShipmentTypes === "all") return
    if (!allowedShipmentTypes.includes(shipmentType)) {
      setShipmentType("all")
    }
  }, [allowedShipmentTypes, isRestored, setShipmentType, shipmentType])

  return (
    <Card
      className={cn(
        glassPanel,
        "relative min-w-0 gap-0 overflow-hidden rounded-2xl p-5 shadow-none sm:p-6"
      )}
    >
      <CardHeader className="flex flex-col gap-4 pb-0 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-lg">Shipments by voyage</CardTitle>
          <p className="text-xs text-muted-foreground">Live · not affected by timeframe</p>
          <CardDescription className="max-w-2xl text-[13px]">
            {selectedStatus?.description ?? "Keep track of shipments by vessel voyage"}
          </CardDescription>
        </div>

        <Tabs
          value={voyageStatus}
          onValueChange={(value) => {
            if (
              value === "draft" ||
              value === "backup" ||
              value === "ongoing" ||
              value === "finished"
            ) {
              setVoyageStatus(value)
            }
          }}
          className="gap-0"
        >
          <TabsList
            className="scrollbar-none h-11 w-full min-w-0 justify-start gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 sm:w-fit"
            aria-label="Voyage status"
          >
            {VOYAGE_STATUS_OPTIONS.map((option) => (
              <TabsTrigger
                key={option.value}
                value={option.value}
                className={cn(glassTabsTrigger, "min-w-[5.5rem] px-4")}
              >
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {showTypeFilter ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {!isRestored || isLoading ? (
                <span>Loading voyages…</span>
              ) : error ? (
                <span>Unable to load summary</span>
              ) : filteredData?.length ? (
                <>
                  <span className="font-medium text-foreground">
                    {voyageCount} voyage{voyageCount === 1 ? "" : "s"}
                  </span>
                  <span className="mx-1.5 text-muted-foreground/50">·</span>
                  <span>
                    {shipmentCount} shipment{shipmentCount === 1 ? "" : "s"}
                    {typeLabel ? (
                      <>
                        {" "}
                        <span className="text-foreground/80">({typeLabel})</span>
                      </>
                    ) : null}
                  </span>
                </>
              ) : (
                <span>No matching voyages</span>
              )}
            </p>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter by shipment type"
            >
              <span className="mr-1 text-xs text-muted-foreground">Type</span>
              {typeOptions.map((option) => (
                <TypeFilterChip
                  key={option.value}
                  label={option.label}
                  tone={option.value}
                  count={typeCounts[option.value]}
                  active={shipmentType === option.value}
                  onClick={() => setShipmentType(option.value)}
                  ariaLabel={
                    option.value === "all"
                      ? "Show all shipment types"
                      : `Show ${option.label.toLowerCase()} shipments`
                  }
                />
              ))}
            </div>
          </div>
        ) : null}

        {!isRestored || isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton
                key={index}
                className="h-28 rounded-xl"
              />
            ))}
          </div>
        ) : error ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {error.message || "Unable to load voyage shipments."}
          </p>
        ) : !filteredData?.length ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {shipmentType === "all"
              ? selectedStatus?.empty
              : `No ${typeLabel?.toLowerCase() ?? "matching"} shipments found for ${selectedStatus?.label.toLowerCase() ?? "these"} voyages.`}
          </p>
        ) : (
          <>
          {/* Overview stays short: the first few voyages, the rest on request. */}
          {(showAllVoyages ? filteredData : filteredData.slice(0, VOYAGE_PREVIEW)).map((voyage) => (
            <div
              key={voyage.vesselId}
              className={cn(tableShell, "overflow-x-auto rounded-xl")}
            >
              <div className="flex flex-col gap-1 border-b border-border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                    <IconShip className="size-[18px]" aria-hidden />
                  </span>
                  <div>
                  <p className={cn("font-semibold", brandText)}>
                    <EntityLink type="vessel" id={voyage.vesselId} title={vesselLabel(voyage) ?? undefined}>
                      {vesselLabel(voyage)}
                    </EntityLink>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    ETD {formatDateTime(voyage.etd)}
                  </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-sm text-muted-foreground">
                    {voyage.shipments.length} shipment
                    {voyage.shipments.length === 1 ? "" : "s"}
                  </p>
                  <ShipmentQuickAddLink
                    vesselId={voyage.vesselId}
                    vesselName={vesselLabel(voyage) ?? "this vessel"}
                  />
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow className={tableHeaderRow}>
                    <TableHead className={tableHeaderCell}>Customer</TableHead>
                    <TableHead className={tableHeaderCell}>Vessel / Voyage</TableHead>
                    <TableHead className={tableHeaderCell}>Route</TableHead>
                    <TableHead className={tableHeaderCell}>Booking / BL</TableHead>
                    <TableHead className={tableHeaderCell}>Services</TableHead>
                    <TableHead className={cn(tableHeaderCell, "min-w-[10rem]")}>
                      Remarks
                    </TableHead>
                    <TableHead className={cn(tableHeaderCell, "min-w-[12rem]")}>
                      Containers
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {voyage.shipments.map((shipment) => (
                    <TableRow key={shipment.id} className={tableRowClass}>
                      <TableCell className={tableCellClass}>
                        <CustomerCell
                          name={shipment.customerName}
                          code={shipment.customerCode}
                          shipper={shipment.customerShipper}
                          type={shipment.shipmentType}
                        />
                      </TableCell>
                      <TableCell className={tableCellClass}>
                        <OrderCell
                          id={shipment.id}
                          reference={vesselLabel(voyage) ?? "No vessel"}
                          canReadShipments={canReadShipments}
                        />
                      </TableCell>
                      <TableCell className={tableCellClass}>
                        <RouteCell
                          departure={shipment.portDeparture}
                          destination={shipment.portDestination}
                        />
                      </TableCell>
                      <TableCell className={tableCellClass}>
                        <LabeledStack
                          items={[
                            { label: "Booking", value: shipment.bookingNumber },
                            { label: "BL", value: shipment.blNumber },
                          ]}
                        />
                      </TableCell>
                      <TableCell className={tableCellClass}>
                        {shipment.services.length ? (
                          <LabeledStack
                            labelClassName="w-16 normal-case tracking-normal text-[11px]"
                            items={shipment.services.map((line) => ({
                              label: line.serviceName,
                              value: line.vendor,
                            }))}
                          />
                        ) : (
                          <span className={secondaryText}>—</span>
                        )}
                      </TableCell>
                      <TableCell
                        className={cn(
                          tableCellClass,
                          "min-w-[10rem] max-w-[16rem] whitespace-normal"
                        )}
                      >
                        {shipment.remarks?.trim() ? (
                          <span
                            className={cn(secondaryText, "line-clamp-2")}
                            title={shipment.remarks}
                          >
                            {shipment.remarks}
                          </span>
                        ) : (
                          <span className={secondaryText}>—</span>
                        )}
                      </TableCell>
                      <TableCell
                        className={cn(
                          tableCellClass,
                          "min-w-[12rem] max-w-[18rem] whitespace-normal"
                        )}
                      >
                        <ContainerSummaryTags containers={shipment.containers ?? []} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ))}
          {filteredData.length > VOYAGE_PREVIEW ? (
            <Button variant="outline" className="mx-auto flex" onClick={() => setShowAllVoyages((v) => !v)}>
              {showAllVoyages ? "Show fewer voyages" : `Show all ${filteredData.length} voyages`}
            </Button>
          ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}
