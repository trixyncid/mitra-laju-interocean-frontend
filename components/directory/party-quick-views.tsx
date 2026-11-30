"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  IconArrowUpRight,
  IconBuildingWarehouse,
  IconPencil,
  IconUsersGroup,
  IconX,
  type Icon,
} from "@tabler/icons-react"

import type { QuickViewProps } from "@/components/entities/entity-views"
import { formatIdrCompact } from "@/components/dashboard/overview-card"
import { RecordLink } from "@/components/record-link"
import { Button } from "@/components/ui/button"
import { PaymentStatusChip, ShipmentLifecycleChip, StatusChip } from "@/components/ui/status-chip"
import { ShipmentTypeTags } from "@/components/ui/shipment-type-tag"
import { useCustomerById } from "@/hooks/use-customers"
import { usePermissions } from "@/hooks/use-permissions"
import { filteredListHref } from "@/hooks/use-persisted-table-state"
import { useVendorById } from "@/hooks/use-vendors"
import { VENDOR_INVOICE_MODULE_ENABLED } from "@/lib/feature-flags"
import type { AppModule } from "@/lib/permissions"
import { salesKeys } from "@/lib/query-keys"
import { shipmentReference, vesselLabel } from "@/lib/shipment-reference"
import { localDate, vendorInvoiceInvoiceTotals } from "@/lib/utils"
import { salesService } from "@/services/sales.service"

const RECENT = 5

function Shell({
  icon: TypeIcon,
  name,
  code,
  href,
  editLabel,
  canEdit,
  badges,
  onClose,
  children,
}: {
  icon: Icon
  name: string
  code: string
  href: string
  editLabel: string
  canEdit: boolean
  badges: ReactNode
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="border-b border-border p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl brand-fill">
              <TypeIcon className="size-6" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-foreground sm:text-xl">{name}</h1>
              <p className="truncate font-mono text-sm text-muted-foreground">{code}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button asChild variant="ghost" size="icon" aria-label="Open full page" title="Open full page">
              <Link href={href}>
                <IconArrowUpRight />
              </Link>
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close details">
              <IconX />
            </Button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {badges}
          {canEdit ? (
            <Button asChild variant="outline" className="ml-auto">
              <Link href={href}>
                <IconPencil className="size-4" />
                {editLabel}
              </Link>
            </Button>
          ) : null}
        </div>
      </header>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">{children}</div>
    </div>
  )
}

function Section({ title, count, more, children }: { title: string; count?: number; more?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium text-foreground">
          {title}
          {count !== undefined ? <span className="ml-1.5 text-muted-foreground tabular-nums">{count}</span> : null}
        </h2>
        {more}
      </div>
      {children}
    </section>
  )
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-muted/70 p-4 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

const Empty = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>
const listClass = "divide-y divide-border rounded-xl border border-border"
const rowClass = "flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
const linkClass = "truncate font-medium text-foreground hover:underline"

function SeeAll({ href, module, children }: { href: string; module: AppModule; children: ReactNode }) {
  const { canView } = usePermissions()
  if (!canView(module)) return null
  return (
    <Link href={href} className="text-xs font-medium text-primary hover:underline">
      {children}
    </Link>
  )
}

function Placeholder({ onClose, label }: { onClose: () => void; label: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <p className="text-sm text-muted-foreground">{label}</p>
      <Button variant="outline" onClick={onClose}>
        Close
      </Button>
    </div>
  )
}

export function CustomerQuickView({ id, onClose }: QuickViewProps) {
  const { can, canView } = usePermissions()
  const { data, isLoading, error } = useCustomerById(id)
  const sales = useQuery({
    queryKey: [...salesKeys.lists(), "customer", id],
    queryFn: () => salesService.getAll({ page: 1, pageSize: RECENT, columns: { customer: [id] } }),
    enabled: canView("SALES"),
  })

  if (isLoading) return <Placeholder onClose={onClose} label="Loading customer…" />
  if (error || !data) return <Placeholder onClose={onClose} label="We could not load this customer." />

  const shippers = Array.isArray(data.customerShippers) ? data.customerShippers : []
  const shipments = Array.isArray(data.shipments) ? data.shipments : []
  const contacts = shippers.flatMap((shipper) =>
    (shipper.customerLocations ?? []).flatMap((location) =>
      (location.customerContacts ?? []).map((contact) => ({ ...contact, shipper: shipper.name, city: location.city }))
    )
  )
  const recentShipments = [...shipments]
    .sort((a, b) => (b.shipmentOperational?.eta ?? "").localeCompare(a.shipmentOperational?.eta ?? ""))
    .slice(0, RECENT)
  const byCustomer = { columns: { customer: [{ value: data.id, label: data.customerName }] } }

  return (
    <Shell
      icon={IconUsersGroup}
      name={data.customerName}
      code={data.customerCode}
      href={`/dashboard/customers/${data.id}`}
      editLabel="Edit customer"
      canEdit={can("CUSTOMER", "edit")}
      badges={
        <>
          <StatusChip active={Boolean(data.isActive)} />
          <ShipmentTypeTags types={data.shipmentTypes} />
        </>
      }
      onClose={onClose}
    >
      <Facts
        rows={[
          ["Tax ID (NPWP)", data.npwp ? <span className="font-mono">{data.npwp}</span> : "Not added yet"],
          ["Address", data.address?.trim() || "Not added yet"],
          ["Last change", `${localDate(data.updatedAt)}${data.updatedBy?.name ? ` by ${data.updatedBy.name}` : ""}`],
        ]}
      />

      <Section title="Shippers" count={shippers.length}>
        {shippers.length ? (
          <p className="text-sm text-foreground">{shippers.map((shipper) => shipper.name).join(", ")}</p>
        ) : (
          <Empty>No shippers yet.</Empty>
        )}
      </Section>

      <Section
        title="Recent shipments"
        count={shipments.length}
        more={<SeeAll module="SHIPMENT" href={filteredListHref("/dashboard/shipments", byCustomer)}>See all</SeeAll>}
      >
        {recentShipments.length ? (
          <ul className={listClass}>
            {recentShipments.map((shipment) => {
              const op = shipment.shipmentOperational
              const route = [op?.portDeparture?.portName, op?.portDestination?.portName].filter(Boolean).join(" → ")
              return (
                <li key={shipment.id} className={rowClass}>
                  <div className="min-w-0">
                    <RecordLink
                      module="SHIPMENT"
                      href={`/dashboard/shipments/${shipment.id}`}
                      view={{ type: "shipment", id: shipment.id, title: shipmentReference(shipment) }}
                      className={`block ${linkClass}`}
                    >
                      {vesselLabel(op?.vessel) ?? "No vessel yet"}
                    </RecordLink>
                    <p className="truncate text-xs text-muted-foreground">
                      {route || "No route yet"} · {op?.eta ? `ETA ${localDate(op.eta)}` : "No ETA"}
                    </p>
                  </div>
                  <ShipmentLifecycleChip status={shipment.status} />
                </li>
              )
            })}
          </ul>
        ) : (
          <Empty>No shipments yet.</Empty>
        )}
      </Section>

      {canView("SALES") ? (
        <Section
          title="Sales jobs"
          count={sales.data?.pagination.total}
          more={<SeeAll module="SALES" href={filteredListHref("/dashboard/sales", byCustomer)}>See all</SeeAll>}
        >
          {sales.isLoading ? (
            <Empty>Loading sales jobs…</Empty>
          ) : sales.error ? (
            <Empty>Could not load sales jobs.</Empty>
          ) : sales.data?.items.length ? (
            <ul className={listClass}>
              {sales.data.items.map((job) => (
                <li key={job.id} className={rowClass}>
                  <RecordLink
                    module="SALES"
                    href={`/dashboard/sales/${job.id}`}
                    view={{ type: "sales", id: job.id, title: job.salesNumber }}
                    className={`font-mono ${linkClass}`}
                  >
                    {job.salesNumber}
                  </RecordLink>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {job.shipment ? shipmentReference(job.shipment) : "Other job"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No sales jobs yet.</Empty>
          )}
        </Section>
      ) : null}

      <Section title="Contacts" count={contacts.length}>
        {contacts.length ? (
          <ul className={listClass}>
            {contacts.slice(0, RECENT).map((contact) => (
              <li key={contact.id} className="px-3.5 py-2.5 text-sm">
                <p className="font-medium text-foreground">{contact.contactName}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[contact.shipper, contact.city, contact.phoneNumber, contact.email].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No contacts yet.</Empty>
        )}
      </Section>
    </Shell>
  )
}

export function VendorQuickView({ id, onClose }: QuickViewProps) {
  const { can } = usePermissions()
  const { data, isLoading, error } = useVendorById(id)

  if (isLoading) return <Placeholder onClose={onClose} label="Loading vendor…" />
  if (error || !data) return <Placeholder onClose={onClose} label="We could not load this vendor." />

  const services = data.services ?? []
  const locations = Array.isArray(data.vendorLocations) ? data.vendorLocations : []
  const invoices = Array.isArray(data.vendorInvoices) ? data.vendorInvoices : []
  const invoiceDate = (invoice: (typeof invoices)[number]) =>
    invoice.vendorInvoiceDate ?? invoice.createdAt ?? invoice.updatedAt ?? ""
  const recentInvoices = [...invoices].sort((a, b) => invoiceDate(b).localeCompare(invoiceDate(a))).slice(0, RECENT)

  return (
    <Shell
      icon={IconBuildingWarehouse}
      name={data.vendorName}
      code={data.vendorCode}
      href={`/dashboard/vendors/${data.id}`}
      editLabel="Edit vendor"
      canEdit={can("VENDOR", "edit")}
      badges={
        <>
          <StatusChip active={Boolean(data.isActive)} />
          <ShipmentTypeTags types={data.shipmentTypes} />
        </>
      }
      onClose={onClose}
    >
      <Facts
        rows={[
          ["Tax ID (NPWP)", data.npwp ? <span className="font-mono">{data.npwp}</span> : "Not added yet"],
          ["Last change", `${localDate(data.updatedAt)}${data.updatedBy?.name ? ` by ${data.updatedBy.name}` : ""}`],
        ]}
      />

      <Section title="Services" count={services.length}>
        {services.length ? (
          <ul className="flex flex-wrap gap-2">
            {services.map((service) => (
              <li key={service.id}>
                <RecordLink
                  module="SERVICE"
                  href="/dashboard/services"
                  view={{ type: "service", id: service.id, title: service.serviceName }}
                  className="inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground hover:underline"
                >
                  {service.serviceName}
                </RecordLink>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No services tagged.</Empty>
        )}
      </Section>

      {VENDOR_INVOICE_MODULE_ENABLED ? (
        <Section
          title="Recent vendor invoices"
          count={invoices.length}
          more={
            <SeeAll
              module="VENDOR_INVOICE"
              href={filteredListHref("/dashboard/vendor-invoices", {
                columns: { vendor: [{ value: data.id, label: data.vendorName }] },
              })}
            >
              See all
            </SeeAll>
          }
        >
          {recentInvoices.length ? (
            <ul className={listClass}>
              {recentInvoices.map((invoice) => (
                <li key={invoice.id} className={rowClass}>
                  <div className="min-w-0">
                    <RecordLink
                      module="VENDOR_INVOICE"
                      href={`/dashboard/vendor-invoices/${invoice.id}`}
                      view={{ type: "vendorInvoice", id: invoice.id, title: invoice.vendorInvoiceNumber }}
                      className={`block font-mono ${linkClass}`}
                    >
                      {invoice.vendorInvoiceNumber}
                    </RecordLink>
                    <p className="text-xs text-muted-foreground">
                      {localDate(invoiceDate(invoice))} ·{" "}
                      {formatIdrCompact(vendorInvoiceInvoiceTotals(invoice.vendorInvoiceBreakdowns ?? []).net)}
                    </p>
                  </div>
                  <PaymentStatusChip paid={invoice.status === "PAID"} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No vendor invoices yet.</Empty>
          )}
        </Section>
      ) : null}

      <Section title="Offices and contacts" count={locations.length}>
        {locations.length ? (
          <ul className={listClass}>
            {locations.map((location) => (
              <li key={location.id} className="px-3.5 py-2.5 text-sm">
                <p className="font-medium text-foreground">
                  {[location.city, location.country].filter(Boolean).join(", ") || location.addressLine1 || "Office"}
                </p>
                {(location.vendorContacts ?? []).map((contact) => (
                  <p key={contact.id} className="truncate text-xs text-muted-foreground">
                    {[contact.contactName, contact.phoneNumber, contact.email].filter(Boolean).join(" · ")}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No offices yet.</Empty>
        )}
      </Section>
    </Shell>
  )
}
