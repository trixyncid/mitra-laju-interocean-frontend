"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { IconArrowUpRight, IconUsers, IconX, type Icon } from "@tabler/icons-react"

import type { ContainerLookup } from "@/app/dashboard/containers/columns"
import type { Vessel } from "@/app/dashboard/vessels/columns"
import ContainerLookupActionCell from "@/components/action-cell/container-lookup-action-cell"
import PortActionCell from "@/components/action-cell/port-action-cell"
import ServiceActionCell from "@/components/action-cell/service-action-cell"
import VesselActionCell from "@/components/action-cell/vessel-action-cell"
import { PersonAvatar } from "@/components/admin/person-avatar"
import { accessSummary } from "@/components/admin/role-card"
import type { QuickViewProps } from "@/components/entities/entity-views"
import { RecordLink } from "@/components/record-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusChip } from "@/components/ui/status-chip"
import { filteredListHref } from "@/hooks/use-persisted-table-state"
import { usePermissions } from "@/hooks/use-permissions"
import { useRoleById } from "@/hooks/use-roles"
import { useUserById } from "@/hooks/use-users"
import { formatCalendarDate } from "@/lib/date-input"
import { ENTITIES, type EntityType } from "@/lib/entities"
import { portKeys, serviceKeys, vesselKeys } from "@/lib/query-keys"
import { localDate } from "@/lib/utils"
import { containerSizesService, containerTypesService, type ContainerLookupKind } from "@/services/container-lookups.service"
import { portsService } from "@/services/ports.service"
import { servicesService } from "@/services/services.service"
import { vesselsService } from "@/services/vessels.service"

/** `updatedBy` comes back as `{ name }` from the API, though some types say string. */
const byName = (value: unknown) =>
  typeof value === "string" ? value : (value as { name?: string } | null | undefined)?.name

function Shell({
  type,
  title,
  subtitle,
  fullPageId,
  actions,
  onClose,
  loading,
  error,
  children,
}: {
  type: EntityType
  title?: ReactNode
  subtitle?: ReactNode
  /** Shows "Open full page" for records that have one. */
  fullPageId?: string
  actions?: ReactNode
  onClose: () => void
  loading: boolean
  error: Error | null
  children?: ReactNode
}) {
  const meta = ENTITIES[type]
  const TypeIcon: Icon = meta.icon

  if (loading) {
    return (
      <div className="space-y-5 p-6">
        <Skeleton className="h-12 w-2/3 rounded-full" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    )
  }
  if (error || !title) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
        <p className="text-sm text-muted-foreground">
          {error?.message ?? `This ${meta.label.toLowerCase()} could not be loaded.`}
        </p>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="border-b border-border p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl brand-fill">
              <TypeIcon className="size-6" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">{meta.label}</p>
              <h1 className="truncate text-lg font-semibold tracking-tight text-foreground sm:text-xl">{title}</h1>
              {subtitle ? <p className="truncate text-sm text-muted-foreground">{subtitle}</p> : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {fullPageId && meta.href ? (
              <Button asChild variant="ghost" size="icon" aria-label="Open full page" title="Open full page">
                <Link href={meta.href(fullPageId)}>
                  <IconArrowUpRight />
                </Link>
              </Button>
            ) : null}
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close details">
              <IconX />
            </Button>
          </div>
        </div>
        {actions ? <div className="mt-4 flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">{children}</div>
    </div>
  )
}

function Facts({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="surface-inset grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-xl p-4 text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-foreground">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  )
}

const modified = (record: { updatedBy?: unknown; updatedAt?: string }): [string, ReactNode][] => [
  ["Modified by", byName(record.updatedBy)],
  ["Modified at", localDate(record.updatedAt)],
]

export function PortQuickView({ id, onClose }: QuickViewProps) {
  const { data: port, isLoading, error } = useQuery({
    queryKey: [...portKeys.all, "detail", id],
    queryFn: () => portsService.getById(id),
  })
  return (
    <Shell
      type="port"
      title={port?.portName}
      subtitle={port?.portCountry}
      onClose={onClose}
      loading={isLoading}
      error={error}
      actions={port ? <PortActionCell row={{ original: port }} onDeleted={onClose} /> : null}
    >
      {port ? (
        <Facts
          items={[
            ["Country", port.portCountry],
            ["Status", <StatusChip key="status" active={port.isActive} />],
            ...modified(port),
          ]}
        />
      ) : null}
    </Shell>
  )
}

export function VesselQuickView({ id, onClose }: QuickViewProps) {
  const { data: vessel, isLoading, error } = useQuery({
    queryKey: vesselKeys.detail(id),
    queryFn: () => vesselsService.getById(id) as Promise<Vessel>,
  })
  const date = (value: string | null | undefined) => (value ? formatCalendarDate(value) : "TBD")
  return (
    <Shell
      type="vessel"
      title={vessel?.vesselName}
      subtitle={vessel ? `Voyage ${vessel.voyageNumber}` : null}
      onClose={onClose}
      loading={isLoading}
      error={error}
      actions={vessel ? <VesselActionCell row={{ original: vessel }} onDeleted={onClose} /> : null}
    >
      {vessel ? (
        <Facts
          items={[
            ["Voyage", vessel.voyageNumber],
            ["ETD", date(vessel.etd)],
            ["ETA", date(vessel.eta)],
            ["Closing reefer", date(vessel.closingReefer)],
            ["Status", <StatusChip key="status" active={vessel.isActive} />],
            ...modified(vessel),
          ]}
        />
      ) : null}
    </Shell>
  )
}

export function ServiceQuickView({ id, onClose }: QuickViewProps) {
  const { data: service, isLoading, error } = useQuery({
    queryKey: [...serviceKeys.all, "detail", id],
    queryFn: () => servicesService.getById(id),
  })
  const vendors = service?.vendors
  return (
    <Shell
      type="service"
      title={service?.serviceName}
      subtitle={service ? <span className="font-mono">{service.serviceCode}</span> : null}
      onClose={onClose}
      loading={isLoading}
      error={error}
      actions={service ? <ServiceActionCell row={{ original: service }} onDeleted={onClose} /> : null}
    >
      {service ? (
        <>
          <Facts
            items={[
              ["Code", <span key="code" className="font-mono">{service.serviceCode}</span>],
              ["Status", <StatusChip key="status" active={service.isActive} />],
              ...modified(service),
            ]}
          />
          {/* Picker-only roles get the bare record, without vendors. */}
          {vendors ? (
            <section aria-label="Vendors offering this service">
              <h2 className="mb-2 text-sm font-semibold text-foreground">
                Vendors offering it <span className="font-normal text-muted-foreground">({vendors.length})</span>
              </h2>
              {vendors.length ? (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {vendors.map((vendor) => (
                    <li key={vendor.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <RecordLink
                        module="VENDOR"
                        href={`/dashboard/vendors/${vendor.id}`}
                        view={{ type: "vendor", id: vendor.id, title: vendor.vendorName }}
                        className="min-w-0 truncate font-medium text-foreground hover:underline"
                      >
                        {vendor.vendorName}
                      </RecordLink>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{vendor.vendorCode}</span>
                        {vendor.isActive ? null : <StatusChip active={false} />}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No vendor is tagged with this service yet.</p>
              )}
            </section>
          ) : null}
        </>
      ) : null}
    </Shell>
  )
}

function ContainerLookupQuickView({ kind, id, onClose }: QuickViewProps & { kind: ContainerLookupKind }) {
  const { data: lookup, isLoading, error } = useQuery({
    queryKey: [kind === "size" ? "container-sizes" : "container-types", "detail", id],
    queryFn: () => (kind === "size" ? containerSizesService : containerTypesService).getById(id),
  })
  return (
    <Shell
      type={kind === "size" ? "containerSize" : "containerType"}
      title={lookup?.name}
      onClose={onClose}
      loading={isLoading}
      error={error}
      actions={lookup ? <ContainerLookupActionCell kind={kind} row={{ original: lookup as ContainerLookup }} onDeleted={onClose} /> : null}
    >
      {lookup ? (
        <Facts
          items={[
            ["Name", lookup.name],
            ["Status", <StatusChip key="status" active={lookup.isActive} />],
            ...modified(lookup),
          ]}
        />
      ) : null}
    </Shell>
  )
}

export const ContainerSizeQuickView = (props: QuickViewProps) => <ContainerLookupQuickView kind="size" {...props} />
export const ContainerTypeQuickView = (props: QuickViewProps) => <ContainerLookupQuickView kind="type" {...props} />

export function UserQuickView({ id, onClose }: QuickViewProps) {
  const { data: user, isLoading, error } = useUserById(id)
  const role = user?.roleRef
  return (
    <Shell
      type="user"
      title={user ? (
        <span className="flex items-center gap-2">
          <PersonAvatar userId={user.id} name={user.name} hasImage={!!user.image} version={user.updatedAt} className="size-7" fallbackClassName="text-[10px]" />
          <span className="truncate">{user.name}</span>
        </span>
      ) : null}
      subtitle={user?.email}
      fullPageId={user?.id}
      onClose={onClose}
      loading={isLoading}
      error={error}
    >
      {user ? (
        <Facts
          items={[
            ["Email", user.email],
            [
              "Role",
              role ? (
                <RecordLink
                  module="ROLE"
                  href={`/dashboard/roles/${role.id}`}
                  view={{ type: "role", id: role.id, title: role.name }}
                  className="font-medium hover:underline"
                >
                  {role.name}
                </RecordLink>
              ) : (
                user.role
              ),
            ],
            ["Status", <StatusChip key="status" active={user.isActive !== false} />],
            ["Created", localDate(user.createdAt)],
            ["Updated", localDate(user.updatedAt)],
          ]}
        />
      ) : null}
    </Shell>
  )
}

export function RoleQuickView({ id, onClose }: QuickViewProps) {
  const { data: role, isLoading, error } = useRoleById(id)
  const { canView } = usePermissions()
  const users = role?._count.users ?? 0
  return (
    <Shell
      type="role"
      title={role?.name}
      subtitle={role ? <span className="font-mono">{role.slug}</span> : null}
      fullPageId={role?.id}
      onClose={onClose}
      loading={isLoading}
      error={error}
      actions={
        role && users && canView("USER") ? (
          <Button asChild variant="outline">
            <Link href={filteredListHref(ENTITIES.user.listHref, { columns: { role: [{ value: role.id, label: role.name }] } })}>
              <IconUsers className="size-4" />
              See its users
            </Link>
          </Button>
        ) : null
      }
    >
      {role ? (
        <>
          <Facts
            items={[
              ["Type", role.isSystem ? "System" : "Custom"],
              ["Description", role.isSystem ? "Can open and change everything." : role.description || "No description yet."],
              ["Users", users === 0 ? "No one yet" : users === 1 ? "1 person" : `${users} people`],
              ["Updated", localDate(role.updatedAt)],
            ]}
          />
          <section aria-label="What this role can do">
            <h2 className="mb-2 text-sm font-semibold text-foreground">What it can do</h2>
            <p className="surface-inset rounded-xl p-3 text-sm text-foreground">
              {(role.isSystem ? "Full access to every page." : accessSummary(role)) ||
                "No pages yet. Open the role to choose what it can do."}
            </p>
          </section>
        </>
      ) : null}
    </Shell>
  )
}
