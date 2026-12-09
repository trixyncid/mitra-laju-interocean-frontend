"use client"

import { use } from "react"
import { BackLink } from "@/components/layout/back-link"
import { useRouter } from "next/navigation"
import {IconBox, IconEye, IconFile, IconRoute, IconShip} from "@tabler/icons-react"
import { Dot } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import ShipmentOperationalForm from "@/components/forms/shipment-operational-form"
import ShipmentContainerForm from "@/components/forms/shipment-container-form"
import DocumentUploadForm from "@/components/forms/document-upload-form"
import { usePermissions } from "@/hooks/use-permissions"
import { useShipmentById, useUpdateShipment } from "@/hooks/use-shipments"
import { formatCalendarDate } from "@/lib/date-input"
import { cn, localDate } from "@/lib/utils"
import { shipmentReference, vesselLabel } from "@/lib/shipment-reference"
import { shipmentsService } from "@/services/shipments.service"
import ShipmentLoading from "@/components/loading/shipment-loading"
import { PermissionGate } from "@/components/permission-gate"
import { DashboardPage, DashboardPageCard } from "@/components/layout/dashboard-page"
import { ShipmentStatusControl } from "@/components/ui/shipment-status-control"
import {
    ShipmentLifecycleChip,
    TbdChip,
} from "@/components/ui/status-chip"
import type { ShipmentStatus } from "@/lib/shipment-status"
import ErrorPage from "@/components/error-page"
import {
    brandText,
    glassInset,
    glassPanel,
    glassShine,
    metadataIconWell,
    stickyActionCell,
    stickyActionHeaderCell,
    tableCellClass,
    tableHeaderCell,
    tableHeaderRow,
    tableRowClass,
    tableShell,
} from "@/lib/design"
import { ShipmentTypeTag } from "@/components/ui/shipment-type-tag"
import { EntityLink } from "@/components/shipments/entity-link"
import { ShipmentServiceList } from "@/components/shipments/shipment-service-list"
import { ShipmentSalesAction } from "@/components/shipments/shipment-sales-action"
import { ShipmentDeleteButton } from "@/components/shipments/shipment-delete-button"

export type ShipmentOperationalContainer = {
    id?: string
    containerNumber: string | null
    sealNumber: string | null
    containerSizeId: string | null
    containerTypeId: string | null
    containerSize?: { id: string; name: string }
    containerType?: { id: string; name: string }
    isActive: boolean
    updatedAt: string
    updatedBy: { name: string }
}

export type ShipmentOperationalAttachment = {
    id?: string
    attachmentName: string
    filePath: string
    fileName: string
    contentType: string
    size: number
    updatedAt: string
    updatedBy: { name: string }
}

function formatContainerLookup(item?: { name: string } | null) {
    return item?.name || "—"
}

const SETUP_STEPS = ["Route & vessel", "Containers", "Documents"]

function SectionIntro({
    title,
    description,
    action,
}: {
    title: string
    description: string
    action?: React.ReactNode
}) {
    return (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <h2 className="text-headline-md font-semibold tracking-tight">{title}</h2>
                <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
            </div>
            {action ? <div className="shrink-0">{action}</div> : null}
        </div>
    )
}

function EmptyState({
    icon: Icon,
    title,
    description,
    action,
}: {
    icon: React.ComponentType<{ className?: string }>
    title: string
    description: string
    action?: React.ReactNode
}) {
    return (
        <div
            className={cn(
                glassInset,
                "flex flex-col items-center justify-center gap-3 px-6 py-14 text-center"
            )}
        >
            <div className="flex size-12 items-center justify-center rounded-md bg-[rgba(var(--mli-tint-rgb),0.45)] text-[var(--mli-primary-container)]">
                <Icon className="size-6" />
            </div>
            <div className="space-y-1">
                <p className="font-semibold text-foreground">{title}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
            </div>
            {action ? <div className="pt-1">{action}</div> : null}
        </div>
    )
}

function CountPill({ children }: { children: React.ReactNode }) {
    return (
        <span className="inline-flex items-center rounded-md bg-[rgba(var(--mli-tint-rgb),0.4)] px-2.5 py-1 text-xs font-medium text-[var(--mli-primary-container)]">
            {children}
        </span>
    )
}

function OverviewField({
    label,
    children,
    className,
}: {
    label: string
    children: React.ReactNode
    className?: string
}) {
    return (
        <div className={cn("space-y-1.5", className)}>
            <p className="text-xs font-semibold tracking-[0.05em] text-muted-foreground uppercase">
                {label}
            </p>
            <div className="text-sm font-medium text-foreground">{children}</div>
        </div>
    )
}

function formatPort(port: { portName: string; portCountry: string } | null | undefined, id: string | null) {
    if (!port) return null
    return (
        <EntityLink type="port" id={id} title={port.portName}>
            {`${port.portName} (${port.portCountry})`}
        </EntityLink>
    )
}

export default function ShipmentDetailPage({
    params,
}: {
    params: Promise<{ shipmentId: string }>
}) {
    const { shipmentId } = use(params)
    const router = useRouter()
    const { data, isLoading, error } = useShipmentById(shipmentId)
    const updateShipment = useUpdateShipment()
    const { can, canWriteShipmentType, allowedShipmentTypes } = usePermissions()

    if (isLoading) return <ShipmentLoading />
    if (error) return <ErrorPage message={error.message} />
    if (!data) {
        return (
            <ErrorPage
                title="Shipment not found"
                message="Unable to load this shipment."
            />
        )
    }

    const operational = data.shipmentOperational
    const containers = operational?.shipmentOperationalContainers ?? []
    const attachments = data.shipmentOperationalAttachments ?? []
    const hasOperational = operational !== null

    const createOperationalForm = (
        <ShipmentOperationalForm
            mode="create"
            id={undefined}
            shipmentId={data.id}
            shipmentType={undefined}
            portDepartureId={undefined}
            portDestinationId={undefined}
            loadingLocationId={undefined}
            unloadingLocationId={undefined}
            blNumber={undefined}
            bookingNumber={undefined}
            remarks={undefined}
            customerCodeId={data.customerCodeId}
            customerShipperId={data.customerShipperId}
            vesselId={undefined}
            eta={undefined}
            loadingInAt={undefined}
            loadingOutAt={undefined}
        />
    )

    const editOperationalForm = operational ? (
        <ShipmentOperationalForm
            mode="edit"
            id={operational.id}
            shipmentId={data.id}
            isActive={data.isActive}
            shipmentType={operational.shipmentType}
            portDepartureId={operational.portDepartureId ?? undefined}
            portDestinationId={operational.portDestinationId ?? undefined}
            loadingLocationId={operational.loadingLocationId ?? undefined}
            unloadingLocationId={operational.unloadingLocationId ?? undefined}
            blNumber={operational.blNumber ?? undefined}
            bookingNumber={operational.bookingNumber ?? undefined}
            services={operational.services}
            containers={operational.shipmentOperationalContainers}
            remarks={operational.remarks ?? undefined}
            customerCodeId={data.customerCodeId}
            customerShipperId={data.customerShipperId}
            vesselId={operational.vesselId}
            eta={operational.eta ?? undefined}
            loadingInAt={operational.loadingInAt ?? undefined}
            loadingOutAt={operational.loadingOutAt ?? undefined}
        />
    ) : null

    // Each control checks the action it performs, so nobody sees a button the server would refuse.
    const canEditStatus = operational?.shipmentType
        ? canWriteShipmentType(operational.shipmentType, "edit")
        : can("SHIPMENT", "edit") && allowedShipmentTypes === "all"
    const canDelete = operational?.shipmentType
        ? canWriteShipmentType(operational.shipmentType, "delete")
        : can("SHIPMENT", "delete") && allowedShipmentTypes === "all"
    const canEditRows = operational?.shipmentType
        ? canWriteShipmentType(operational.shipmentType, "edit")
        : false
    const canDeleteRows = operational?.shipmentType
        ? canWriteShipmentType(operational.shipmentType, "delete")
        : false

    return (
        <DashboardPage atmosphere>
            <div className="mb-6">
                <BackLink href="/dashboard/shipments">Back to shipments</BackLink>
            </div>

            <section className={cn(glassPanel, "relative overflow-hidden")}>
                <div aria-hidden className={glassShine} />

                <div className="relative space-y-8 p-6 lg:p-8">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex min-w-0 items-start gap-4 sm:gap-5">
                            <div
                                className={cn(
                                    glassInset,
                                    "flex size-14 shrink-0 items-center justify-center sm:size-16"
                                )}
                            >
                                <IconShip className="size-8 text-[var(--mli-primary-container)] sm:size-9" />
                            </div>

                            <div className="min-w-0 space-y-3">
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <h1 className="text-headline-lg tracking-tight">
                                            {shipmentReference(data)}
                                        </h1>
                                        <ShipmentLifecycleChip status={data.status} />
                                        {hasOperational ? (
                                            <ShipmentTypeTag
                                                type={operational.shipmentType}
                                                className="px-3 py-1 text-xs font-semibold tracking-[0.05em]"
                                            />
                                        ) : (
                                            <TbdChip />
                                        )}
                                    </div>
                                    <p
                                        className={cn(
                                            "font-mono text-sm font-medium tracking-wide",
                                            brandText
                                        )}
                                    >
                                        <EntityLink type="customer" id={data.customerCodeId} title={data.customerCode.customerName}>
                                            {data.customerCode.customerCode}
                                        </EntityLink>
                                    </p>
                                </div>

                                <p className="flex flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
                                    <span>
                                        Shipper {data.customerShipper?.name ?? "—"}
                                    </span>
                                    {hasOperational ? (
                                        <>
                                            <Dot className="hidden size-4 sm:inline" />
                                            <span>
                                                Updated{" "}
                                                {localDate(operational.updatedAt)}{" "}
                                                by {operational.updatedBy.name}
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <Dot className="hidden size-4 sm:inline" />
                                            <span>Route and booking not set up yet</span>
                                        </>
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col items-start gap-3 lg:items-end">
                            <div className="flex flex-wrap gap-2 lg:justify-end">
                                <ShipmentSalesAction shipment={data} />
                            </div>
                            {canEditStatus ? (
                                <div className="w-full min-w-[160px] sm:w-44">
                                    <p className="mb-1.5 text-xs font-semibold tracking-[0.05em] text-muted-foreground uppercase lg:text-right">
                                        Status
                                    </p>
                                    <ShipmentStatusControl
                                        value={data.status}
                                        disabled={updateShipment.isPending}
                                        onValueChange={(status: ShipmentStatus) => {
                                            updateShipment.mutate({
                                                id: data.id,
                                                shipment: { status },
                                            })
                                        }}
                                    />
                                </div>
                            ) : null}
                            {hasOperational ? (
                                <>
                                    <div className="flex flex-wrap gap-2 lg:justify-end">
                                        <CountPill>
                                            {containers.length} container
                                            {containers.length === 1 ? "" : "s"}
                                        </CountPill>
                                        <CountPill>
                                            {attachments.length} document
                                            {attachments.length === 1 ? "" : "s"}
                                        </CountPill>
                                    </div>
                                </>
                            ) : null}
                            <div className="flex flex-wrap gap-2 lg:justify-end">
                                {editOperationalForm}
                                {canDelete ? (
                                    <ShipmentDeleteButton
                                        shipmentId={data.id}
                                        onDeleted={() => router.push("/dashboard/shipments")}
                                    />
                                ) : null}
                            </div>
                        </div>
                    </div>

                </div>
            </section>

            {!hasOperational ? (
                <div className="mt-8">
                    <DashboardPageCard>
                        <EmptyState
                            icon={IconRoute}
                            title="Add route & booking details"
                            description="Set the route, vessel, and shipment type to unlock containers and documents."
                            action={createOperationalForm}
                        />
                        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 px-4 pb-2">
                            {SETUP_STEPS.map((step, index) => (
                                <span
                                    key={step}
                                    className="flex items-center gap-2 text-xs text-muted-foreground"
                                >
                                    {index > 0 ? (
                                        <span
                                            aria-hidden
                                            className="text-muted-foreground/50"
                                        >
                                            →
                                        </span>
                                    ) : null}
                                    <span className="rounded-md bg-[rgba(var(--mli-tint-rgb),0.35)] px-2.5 py-1 font-medium">
                                        {step}
                                    </span>
                                </span>
                            ))}
                        </div>
                    </DashboardPageCard>
                </div>
            ) : (
                <div className="mt-8 space-y-6">
                        <DashboardPageCard>
                            <SectionIntro
                                title="Shipment overview"
                                description="Core route, party, and reference details for this shipment."
                            />
                            <div className="grid gap-6 sm:grid-cols-2">
                                <OverviewField label="Customer">
                                    <EntityLink type="customer" id={data.customerCodeId} title={data.customerCode.customerName}>
                                        {`${data.customerCode.customerName} (${data.customerCode.customerCode})`}
                                    </EntityLink>
                                </OverviewField>
                                <OverviewField label="Shipper">
                                    {data.customerShipper?.name ?? "—"}
                                </OverviewField>
                                <OverviewField label="Assigned vessel">
                                    {vesselLabel(operational.vessel) ? (
                                        <EntityLink type="vessel" id={operational.vesselId} title={vesselLabel(operational.vessel) ?? undefined}>
                                            {vesselLabel(operational.vessel)}
                                        </EntityLink>
                                    ) : "—"}
                                </OverviewField>
                                <OverviewField label="Origin port">
                                    {formatPort(operational.portDeparture, operational.portDepartureId) ?? (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                                <OverviewField label="Destination port">
                                    {formatPort(operational.portDestination, operational.portDestinationId) ?? (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                                <OverviewField label="BL number">
                                    {operational.blNumber ? (
                                        operational.blNumber
                                    ) : (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                                <OverviewField label="Booking number">
                                    {operational.bookingNumber ? (
                                        operational.bookingNumber
                                    ) : (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                                <OverviewField label="Services" className="sm:col-span-2">
                                    {operational.services?.length ? (
                                        <ShipmentServiceList lines={operational.services} className="max-w-xl" />
                                    ) : (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                                <OverviewField label="ETA">
                                    {operational.eta ? (
                                        formatCalendarDate(operational.eta)
                                    ) : (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                                <OverviewField label="Loading in at">
                                    {operational.loadingInAt ? (
                                        formatCalendarDate(operational.loadingInAt)
                                    ) : (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                                <OverviewField label="Loading out at">
                                    {operational.loadingOutAt ? (
                                        formatCalendarDate(operational.loadingOutAt)
                                    ) : (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                                <OverviewField
                                    label="Remarks"
                                    className="sm:col-span-2"
                                >
                                    {operational.remarks ? (
                                        <span className="whitespace-pre-wrap font-normal">
                                            {operational.remarks}
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground" aria-label="Not set">—</span>
                                    )}
                                </OverviewField>
                            </div>
                        </DashboardPageCard>

                        <DashboardPageCard>
                            <SectionIntro
                                title="Container details"
                                description="Container numbers, seals, sizes, and types linked to this shipment."
                                action={
                                    <PermissionGate
                                        resource="shipments"
                                        action="create"
                                        shipmentType={operational.shipmentType}
                                        fallback={null}
                                    >
                                        <ShipmentContainerForm
                                            mode="create"
                                            containerNumber={undefined}
                                            sealNumber={undefined}
                                            containerSizeId={undefined}
                                            containerTypeId={undefined}
                                            shipmentOperationalId={operational.id}
                                            shipmentId={data.id}
                                            id={undefined}
                                        />
                                    </PermissionGate>
                                }
                            />
                            {containers.length === 0 ? (
                                <EmptyState
                                    icon={IconBox}
                                    title="No containers yet"
                                    description="Add container numbers and seal details once equipment is assigned."
                                    action={
                                        <PermissionGate
                                            resource="shipments"
                                            action="create"
                                            shipmentType={operational.shipmentType}
                                            fallback={null}
                                        >
                                            <ShipmentContainerForm
                                                mode="create"
                                                containerNumber={undefined}
                                                sealNumber={undefined}
                                                containerSizeId={undefined}
                                                containerTypeId={undefined}
                                                shipmentOperationalId={operational.id}
                                                shipmentId={data.id}
                                                id={undefined}
                                            />
                                        </PermissionGate>
                                    }
                                />
                            ) : (
                                <div className={cn(tableShell, "overflow-x-auto")}>
                                    <table className="w-full min-w-[40rem] text-left">
                                        <thead>
                                            <tr className={tableHeaderRow}>
                                                <th className={tableHeaderCell}>
                                                    Container number
                                                </th>
                                                <th className={tableHeaderCell}>
                                                    Seal number
                                                </th>
                                                <th className={tableHeaderCell}>Size</th>
                                                <th className={tableHeaderCell}>Type</th>
                                                <th className={tableHeaderCell}>
                                                    Last modified by
                                                </th>
                                                <th className={tableHeaderCell}>
                                                    Last modified at
                                                </th>
                                                <th
                                                    className={cn(
                                                        tableHeaderCell,
                                                        stickyActionHeaderCell
                                                    )}
                                                />
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {containers.map(
                                                (
                                                    container: ShipmentOperationalContainer
                                                ) => (
                                                    <tr
                                                        key={container.id}
                                                        className={tableRowClass}
                                                    >
                                                        <td className={tableCellClass}>
                                                            {container.containerNumber || "—"}
                                                        </td>
                                                        <td className={tableCellClass}>
                                                            {container.sealNumber || "—"}
                                                        </td>
                                                        <td className={tableCellClass}>
                                                            {formatContainerLookup(container.containerSize)}
                                                        </td>
                                                        <td className={tableCellClass}>
                                                            {formatContainerLookup(container.containerType)}
                                                        </td>
                                                        <td className={tableCellClass}>
                                                            {container.updatedBy.name}
                                                        </td>
                                                        <td className={tableCellClass}>
                                                            {localDate(container.updatedAt)}
                                                        </td>
                                                        <td className={cn(tableCellClass, stickyActionCell)}>
                                                            {canEditRows || canDeleteRows ? (
                                                                <ShipmentContainerForm
                                                                    mode="edit"
                                                                    hideEdit={!canEditRows}
                                                                    hideDelete={!canDeleteRows}
                                                                    containerNumber={
                                                                        container.containerNumber ??
                                                                        undefined
                                                                    }
                                                                    sealNumber={
                                                                        container.sealNumber ??
                                                                        undefined
                                                                    }
                                                                    containerSizeId={
                                                                        container.containerSizeId ??
                                                                        container.containerSize?.id
                                                                    }
                                                                    containerTypeId={
                                                                        container.containerTypeId ??
                                                                        container.containerType?.id
                                                                    }
                                                                    shipmentOperationalId={
                                                                        operational.id
                                                                    }
                                                                    shipmentId={data.id}
                                                                    id={container.id}
                                                                />
                                                            ) : null}
                                                        </td>
                                                    </tr>
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </DashboardPageCard>

                        <DashboardPageCard>
                            <SectionIntro
                                title="Document uploads"
                                description="Supporting files attached to this shipment."
                                action={
                                    <PermissionGate
                                        resource="shipments"
                                        action="create"
                                        shipmentType={operational.shipmentType}
                                        fallback={null}
                                    >
                                        <DocumentUploadForm
                                            mode="create"
                                            shipmentId={data.id}
                                            id={undefined}
                                            attachmentName={undefined}
                                            document={undefined}
                                        />
                                    </PermissionGate>
                                }
                            />
                            {attachments.length === 0 ? (
                                <EmptyState
                                    icon={IconFile}
                                    title="No documents yet"
                                    description="Upload bills of lading, invoices, or other supporting files for this shipment."
                                    action={
                                        <PermissionGate
                                            resource="shipments"
                                            action="create"
                                            shipmentType={operational.shipmentType}
                                            fallback={null}
                                        >
                                            <DocumentUploadForm
                                                mode="create"
                                                shipmentId={data.id}
                                                id={undefined}
                                                attachmentName={undefined}
                                                document={undefined}
                                            />
                                        </PermissionGate>
                                    }
                                />
                            ) : (
                                <div className="space-y-3">
                                    {attachments.map(
                                        (attachment: ShipmentOperationalAttachment) => (
                                            <div
                                                key={attachment.id}
                                                className={cn(
                                                    glassInset,
                                                    "flex items-center justify-between gap-3 px-4 py-3"
                                                )}
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className={metadataIconWell}>
                                                        <IconFile className="size-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-foreground">
                                                            {attachment.attachmentName}
                                                            <span className="text-muted-foreground">
                                                                {" "}
                                                                — {attachment.fileName}
                                                            </span>
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            Last modified{" "}
                                                            {localDate(attachment.updatedAt)}{" "}
                                                            by {attachment.updatedBy.name}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label={`View ${attachment.attachmentName}`}
                                                        title="View document"
                                                        onClick={() => {
                                                            void shipmentsService
                                                                .viewShipmentOperationalAttachment(
                                                                    data.id,
                                                                    attachment.id!
                                                                )
                                                                .catch((err: unknown) => {
                                                                    toast.error(
                                                                        err instanceof Error
                                                                            ? err.message
                                                                            : "Unable to open attachment"
                                                                    )
                                                                })
                                                        }}
                                                    >
                                                        <IconEye className="size-4 text-muted-foreground" />
                                                    </Button>
                                                    {canEditRows || canDeleteRows ? (
                                                        <DocumentUploadForm
                                                            mode="edit"
                                                            hideEdit={!canEditRows}
                                                            hideDelete={!canDeleteRows}
                                                            shipmentId={data.id}
                                                            id={attachment.id}
                                                            attachmentName={
                                                                attachment.attachmentName
                                                            }
                                                            document={undefined}
                                                        />
                                                    ) : null}
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </DashboardPageCard>

                </div>
            )}
        </DashboardPage>
    )
}
