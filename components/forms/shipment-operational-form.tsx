"use client"

import { useMemo, useState } from "react"
import { useForm } from "@tanstack/react-form"
import { IconPencil, IconPlus } from "@tabler/icons-react"

import type { Customer } from "@/app/dashboard/customers/columns"
import type { Port } from "@/app/dashboard/ports/columns"
import type { ShipmentServiceLine } from "@/app/dashboard/shipments/columns"
import type { Vessel } from "@/app/dashboard/vessels/columns"
import { CustomerCombobox } from "@/components/customer-combobox"
import { ActiveStatusField } from "@/components/forms/active-status-field"
import { QuickAddButton } from "@/components/forms/quick-add-button"
import { QuickAddCustomerDialog } from "@/components/forms/quick-add-customer-dialog"
import { QuickAddPortDialog } from "@/components/forms/quick-add-port-dialog"
import { QuickAddShipperDialog } from "@/components/forms/quick-add-shipper-dialog"
import { QuickAddVesselDialog } from "@/components/forms/quick-add-vessel-dialog"
import {
    ShipmentServicesField,
    toServiceLineDrafts,
    toServiceLinePayload,
} from "@/components/forms/shipment-services-field"
import {
    ShipmentContainersField,
    toContainerLineDrafts,
    toContainerLinePayload,
} from "@/components/forms/shipment-containers-field"
import type { ShipmentOperationalContainer } from "@/lib/types/entity-details"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { FieldDescription } from "@/components/ui/field"
import { FormLabel } from "@/components/ui/form-label"
import {
    SearchableCombobox,
    type SearchableComboboxOption,
} from "@/components/searchable-combobox"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { TextField } from "@/components/ui/text-field"
import {
    useGetShippersByCustomerCodeId,
} from "@/hooks/use-customers"
import { usePortSearch, useVesselSearch } from "@/hooks/use-entity-searches"
import { usePermissions } from "@/hooks/use-permissions"
import {
    useCreateShipmentOperational,
    useUpdateShipmentWithOperational,
} from "@/hooks/use-shipments"
import { fieldError } from "@/lib/form-field"
import {
    customerCodeIdSchema,
    customerShipperIdSchema,
} from "@/lib/schemas/shipment"
import {
    portDepartureIdSchema,
    portDestinationIdSchema,
    shipmentTypeFieldSchema,
    vesselIdSchema,
} from "@/lib/schemas/shipment-operational"
import { SHIPMENT_TYPE_OPTIONS } from "@/lib/shipment-types"
import { zodOnChange } from "@/lib/zod-form"
import { vesselLabel } from "@/lib/shipment-reference"

type Shipper = {
    id: string
    name: string
}

export default function ShipmentOperationalForm({
    id,
    shipmentId,
    mode,
    isActive,
    shipmentType,
    portDepartureId,
    portDestinationId,
    loadingLocationId,
    unloadingLocationId,
    vesselId,
    eta,
    loadingInAt,
    loadingOutAt,
    blNumber,
    bookingNumber,
    services,
    containers,
    remarks,
    customerCodeId,
    customerShipperId,
}: {
    id: string | undefined
    shipmentId: string | undefined
    mode: "edit" | "create"
    isActive?: boolean
    shipmentType: string | undefined
    portDepartureId: string | undefined
    portDestinationId: string | undefined
    loadingLocationId: string | undefined
    unloadingLocationId: string | undefined
    vesselId: string | undefined
    eta: string | undefined
    loadingInAt: string | undefined
    loadingOutAt: string | undefined
    blNumber: string | undefined
    bookingNumber: string | undefined
    services?: ShipmentServiceLine[]
    containers?: ShipmentOperationalContainer[]
    remarks: string | undefined
    customerCodeId: string
    customerShipperId: string | undefined
}) {
    const [open, setOpen] = useState(false)
    const { canWriteShipmentType, allowedShipmentTypes, can } = usePermissions()
    const canCreateCustomer = can("CUSTOMER", "create")
    const canCreatePort = can("PORT", "create")
    const canCreateVessel = can("VESSEL", "create")

    const [selectedCustomerCode, setSelectedCustomerCode] = useState(customerCodeId)
    const [selectedShipperId, setSelectedShipperId] = useState(customerShipperId ?? "-")
    const [createdShipper, setCreatedShipper] = useState<Shipper | null>(null)
    const [createdPorts, setCreatedPorts] = useState<SearchableComboboxOption[]>([])
    const [createdVessels, setCreatedVessels] = useState<SearchableComboboxOption[]>([])
    const [customerDialogOpen, setCustomerDialogOpen] = useState(false)
    const [shipperSelectOpen, setShipperSelectOpen] = useState(false)
    const [shipperDialogOpen, setShipperDialogOpen] = useState(false)
    const [vesselDialogOpen, setVesselDialogOpen] = useState(false)
    const [portDialogTarget, setPortDialogTarget] = useState<
        "departure" | "destination" | null
    >(null)
    const [portSearch, setPortSearch] = useState("")
    const [vesselSearch, setVesselSearch] = useState("")

    const { data: portsData, isLoading: portsLoading, isFetching: portsFetching, isError: portsError } =
        usePortSearch(portSearch, open)
    const { data: vesselsData, isLoading: vesselsLoading, isFetching: vesselsFetching, isError: vesselsError } =
        useVesselSearch(vesselSearch, open)
    // Adding route & booking details is a create on the server; changing them is an edit.
    const canEdit =
        mode === "create" ? can("SHIPMENT", "create") : canWriteShipmentType(shipmentType, "edit")

    // Read-only viewers never see this form, so don't fetch customer shippers for them.
    const { data: shippers, isLoading: shippersLoading, error: shippersError } =
        useGetShippersByCustomerCodeId(selectedCustomerCode, canEdit)

    const createShipmentOperational = useCreateShipmentOperational(shipmentId ?? "")
    const updateShipment = useUpdateShipmentWithOperational(shipmentId ?? "")

    const form = useForm({
        defaultValues: {
            id: id ?? "",
            shipmentId: shipmentId ?? "",
            customerCodeId: customerCodeId,
            customerShipperId: customerShipperId ?? "-",
            isActive: isActive ?? true,
            shipmentType: shipmentType ?? "",
            eta: eta ?? "",
            loadingInAt: loadingInAt ?? "",
            loadingOutAt: loadingOutAt ?? "",
            portDepartureId: portDepartureId ?? "",
            portDestinationId: portDestinationId ?? "",
            loadingLocationId: loadingLocationId ?? "",
            unloadingLocationId: unloadingLocationId ?? "",
            vesselId: vesselId ?? "",
            blNumber: blNumber ?? "",
            bookingNumber: bookingNumber ?? "",
            services: toServiceLineDrafts(services),
            containers: toContainerLineDrafts(containers),
            remarks: remarks ?? "",
        },
        onSubmit: async ({ value }) => {
            const normalizeOptionalId = (optionalId: string) => {
                if (optionalId !== "") return optionalId
                return mode === "create" ? undefined : null
            }

            const operational = {
                shipmentId: value.shipmentId,
                shipmentType: value.shipmentType,
                eta: value.eta === "" ? null : value.eta,
                loadingInAt: value.loadingInAt === "" ? null : value.loadingInAt,
                loadingOutAt: value.loadingOutAt === "" ? null : value.loadingOutAt,
                portDepartureId: normalizeOptionalId(value.portDepartureId),
                portDestinationId: normalizeOptionalId(value.portDestinationId),
                loadingLocationId: normalizeOptionalId(value.loadingLocationId),
                unloadingLocationId: normalizeOptionalId(value.unloadingLocationId),
                vesselId: value.vesselId,
                blNumber: value.blNumber,
                bookingNumber: value.bookingNumber,
                services: toServiceLinePayload(value.services),
                containers: toContainerLinePayload(value.containers),
                remarks: value.remarks.trim() === "" ? (mode === "create" ? undefined : null) : value.remarks,
            }

            if (mode === "create") {
                createShipmentOperational.mutate(
                    {
                        shipmentId: shipmentId ?? "",
                        shipmentOperational: operational,
                    },
                    {
                        onSuccess: () => {
                            setOpen(false)
                            form.reset()
                        },
                    }
                )
                return
            }

            updateShipment.mutate(
                {
                    shipment: {
                        customerCodeId: value.customerCodeId,
                        customerShipperId: value.customerShipperId,
                        isActive: value.isActive,
                    },
                    operationalId: id ?? "",
                    operational,
                },
                {
                    onSuccess: () => {
                        setOpen(false)
                        form.reset()
                    },
                }
            )
        },
    })

    const shipmentTypeOptions = useMemo(
        () =>
            allowedShipmentTypes === "all"
                ? SHIPMENT_TYPE_OPTIONS
                : SHIPMENT_TYPE_OPTIONS.filter((option) =>
                      allowedShipmentTypes.includes(option.value)
                  ),
        [allowedShipmentTypes]
    )

    const shipmentTypeItems = useMemo<SearchableComboboxOption[]>(
        () =>
            shipmentTypeOptions.map((option) => ({
                value: option.value,
                label: option.label,
            })),
        [shipmentTypeOptions]
    )

    const portItems = useMemo<SearchableComboboxOption[]>(() => {
        const items =
            portsData?.items?.map((port: Port) => ({
                value: port.id ?? "",
                label: `${port.portName}, ${port.portCountry}`,
            })) ?? []
        const extras = createdPorts.filter(
            (port) => !items.some((item) => item.value === port.value)
        )
        return [...extras, ...items]
    }, [createdPorts, portsData?.items])

    const vesselItems = useMemo<SearchableComboboxOption[]>(() => {
        const items =
            vesselsData?.items?.map((vessel: Vessel) => ({
                value: vessel.id ?? "",
                label: vesselLabel(vessel) ?? "",
            })) ?? []
        const extras = createdVessels.filter(
            (vessel) => !items.some((item) => item.value === vessel.value)
        )
        return [...extras, ...items]
    }, [createdVessels, vesselsData?.items])

    const shipperItems = useMemo<Shipper[]>(() => {
        const items = shippers ?? []
        if (createdShipper && !items.some((shipper) => shipper.id === createdShipper.id)) {
            return [createdShipper, ...items]
        }
        return items
    }, [createdShipper, shippers])

    if (!canEdit) return null

    const isPending =
        mode === "create"
            ? createShipmentOperational.isPending
            : updateShipment.isPending

    function applyCreatedCustomer(customer: Customer) {
        if (!customer.id) return
        form.setFieldValue("customerCodeId", customer.id)
        setSelectedCustomerCode(customer.id)
        setSelectedShipperId("-")
        setCreatedShipper(null)
        form.setFieldValue("customerShipperId", "-")
        form.setFieldValue("loadingLocationId", "")
        form.setFieldValue("unloadingLocationId", "")
    }

    function applyCreatedShipper(shipper: Shipper) {
        setCreatedShipper(shipper)
        form.setFieldValue("customerShipperId", shipper.id)
        setSelectedShipperId(shipper.id)
        form.setFieldValue("loadingLocationId", "")
    }

    function applyCreatedVessel(vessel: Vessel) {
        if (!vessel.id) return
        setCreatedVessels((current) => [
            {
                value: vessel.id ?? "",
                label: vesselLabel(vessel) ?? "",
            },
            ...current.filter((item) => item.value !== vessel.id),
        ])
        form.setFieldValue("vesselId", vessel.id)
    }

    function applyCreatedPort(port: Port) {
        if (!port.id) return
        setCreatedPorts((current) => [
            {
                value: port.id ?? "",
                label: `${port.portName}, ${port.portCountry}`,
            },
            ...current.filter((item) => item.value !== port.id),
        ])
        if (portDialogTarget === "departure") {
            form.setFieldValue("portDepartureId", port.id)
        }
        if (portDialogTarget === "destination") {
            form.setFieldValue("portDestinationId", port.id)
        }
    }

    return (
        <div className="flex items-center gap-x-2">
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    {mode === "edit" ? (
                        <Button variant="outline">
                            <IconPencil className="size-4" />
                            Edit shipment
                        </Button>
                    ) : (
                        <Button>
                            <IconPlus /> Add route & booking details
                        </Button>
                    )}
                </DialogTrigger>
                <DialogContent
                    className="flex max-h-[min(92dvh,920px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
                    onInteractOutside={(e) => {
                        const target = e.target as Element
                        if (target.closest('[data-slot="combobox-content"]')) {
                            e.preventDefault()
                        }
                    }}
                >
                    <DialogHeader className="shrink-0 border-b border-[rgba(var(--mli-tint-rgb),0.4)] px-6 py-5 pr-12">
                        <DialogTitle>
                            {mode === "edit" ? "Edit shipment" : "Add route & booking details"}
                        </DialogTitle>
                    </DialogHeader>
                    <form
                        className="flex min-h-0 flex-1 flex-col"
                        onSubmit={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            form.handleSubmit()
                        }}
                    >
                        <div className="min-h-0 flex-1 space-y-8 overflow-y-auto overscroll-contain px-6 py-5">
                            {mode === "edit" ? (
                                <section className="space-y-4">
                                    <div>
                                        <h2 className="text-headline-md font-semibold">
                                            Shipment details
                                        </h2>
                                        <p className="text-sm text-muted-foreground">
                                            Update the customer and shipper. Change the status from the shipment header.
                                        </p>
                                    </div>

                                    <form.Field
                                        name="customerCodeId"
                                        validators={{
                                            onChange: zodOnChange(customerCodeIdSchema),
                                        }}
                                    >
                                        {(field) => (
                                            <CustomerCombobox
                                                id={field.name}
                                                value={field.state.value}
                                                onValueChange={(nextValue) => {
                                                    field.handleChange(nextValue)
                                                    setSelectedCustomerCode(nextValue)
                                                    setSelectedShipperId("-")
                                                    setCreatedShipper(null)
                                                    form.setFieldValue("customerShipperId", "-")
                                                    form.setFieldValue("loadingLocationId", "")
                                                    form.setFieldValue("unloadingLocationId", "")
                                                }}
                                                error={fieldError(field.state.meta.errors)}
                                                required
                                                enabled={open}
                                                placeholder="Search customer code or name..."
                                                onQuickAdd={
                                                    canCreateCustomer
                                                        ? () => setCustomerDialogOpen(true)
                                                        : undefined
                                                }
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name="customerShipperId"
                                        validators={{
                                            onChange: zodOnChange(customerShipperIdSchema),
                                        }}
                                    >
                                        {(field) => (
                                            <div>
                                                <FormLabel
                                                    htmlFor={field.name}
                                                    className="my-2"
                                                    required
                                                >
                                                    Customer Shipper
                                                </FormLabel>
                                                <Select
                                                    open={shipperSelectOpen}
                                                    onOpenChange={setShipperSelectOpen}
                                                    value={field.state.value}
                                                    onValueChange={(nextValue) => {
                                                        field.handleChange(nextValue)
                                                        setSelectedShipperId(nextValue)
                                                        form.setFieldValue(
                                                            "loadingLocationId",
                                                            ""
                                                        )
                                                    }}
                                                >
                                                    <SelectTrigger
                                                        id={field.name}
                                                        className="w-full"
                                                    >
                                                        <SelectValue placeholder="Select customer code to enable shipper selection" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {shippersLoading ? (
                                                            <SelectItem
                                                                value="_loading"
                                                                disabled
                                                            >
                                                                Loading...
                                                            </SelectItem>
                                                        ) : shippersError ? (
                                                            <SelectItem
                                                                value="_error"
                                                                disabled
                                                            >
                                                                Unable to load shippers
                                                            </SelectItem>
                                                        ) : shipperItems.length === 0 ? (
                                                            <SelectItem value="-">
                                                                No shippers found for this
                                                                customer code
                                                            </SelectItem>
                                                        ) : (
                                                            shipperItems.map(
                                                                (shipper: Shipper) => (
                                                                    <SelectItem
                                                                        key={shipper.id}
                                                                        value={
                                                                            shipper.id ?? ""
                                                                        }
                                                                    >
                                                                        {shipper.name}
                                                                    </SelectItem>
                                                                )
                                                            )
                                                        )}
                                                        {canCreateCustomer ? (
                                                            <div
                                                                className="-mx-1 mt-1 border-t border-[rgba(var(--mli-tint-rgb),0.4)]"
                                                                onMouseDown={(event) =>
                                                                    event.preventDefault()
                                                                }
                                                                onPointerDown={(event) =>
                                                                    event.preventDefault()
                                                                }
                                                            >
                                                                <QuickAddButton
                                                                    label="Add new shipper"
                                                                    disabled={
                                                                        !selectedCustomerCode
                                                                    }
                                                                    onClick={() => {
                                                                        setShipperSelectOpen(
                                                                            false
                                                                        )
                                                                        queueMicrotask(() =>
                                                                            setShipperDialogOpen(
                                                                                true
                                                                            )
                                                                        )
                                                                    }}
                                                                />
                                                            </div>
                                                        ) : null}
                                                    </SelectContent>
                                                </Select>
                                                {field.state.meta.errors.length ? (
                                                    <em className="text-xs text-[var(--mli-on-error-container)]">
                                                        {fieldError(field.state.meta.errors)}
                                                    </em>
                                                ) : !selectedCustomerCode ? (
                                                    <FieldDescription className="mt-2">
                                                        Select a customer first to add or
                                                        choose a shipper.
                                                    </FieldDescription>
                                                ) : null}
                                            </div>
                                        )}
                                    </form.Field>

                                    <form.Field name="isActive">
                                        {(field) => (
                                            <ActiveStatusField
                                                id={field.name}
                                                value={field.state.value === true}
                                                onChange={(checked) =>
                                                    field.handleChange(checked)
                                                }
                                                description="Inactive shipments stay in history but are hidden from active workflows."
                                            />
                                        )}
                                    </form.Field>
                                </section>
                            ) : null}

                            <section className="space-y-4">
                                {mode === "edit" ? (
                                    <div>
                                        <h2 className="text-headline-md font-semibold">
                                            Route and booking
                                        </h2>
                                        <p className="text-sm text-muted-foreground">
                                            Update the route, vessel, and shipment type.
                                        </p>
                                    </div>
                                ) : null}

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <form.Field
                                        name="shipmentType"
                                        validators={{
                                            onChange: zodOnChange(shipmentTypeFieldSchema),
                                        }}
                                    >
                                        {(field) => (
                                            <SearchableCombobox
                                                id={field.name}
                                                label="Shipment type"
                                                value={field.state.value}
                                                onValueChange={(nextValue) =>
                                                    field.handleChange(nextValue)
                                                }
                                                items={shipmentTypeItems}
                                                error={fieldError(field.state.meta.errors)}
                                                required
                                                placeholder="Search shipment type..."
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name="vesselId"
                                        validators={{ onChange: zodOnChange(vesselIdSchema) }}
                                    >
                                        {(field) => (
                                            <SearchableCombobox
                                                id={field.name}
                                                label="Vessel"
                                                value={field.state.value}
                                                onValueChange={(nextValue) =>
                                                    field.handleChange(nextValue)
                                                }
                                                items={vesselItems}
                                                error={fieldError(field.state.meta.errors)}
                                                required
                                                isLoading={vesselsLoading}
                  isSearching={vesselsFetching}
                  searchError={vesselsError}
                  onSearchTermChange={setVesselSearch}
                                                placeholder="Search vessel..."
                                                emptyMessage="No vessels found."
                                                quickAddLabel="Add new vessel"
                                                onQuickAdd={
                                                    canCreateVessel
                                                        ? () => setVesselDialogOpen(true)
                                                        : undefined
                                                }
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name="portDepartureId"
                                        validators={{
                                            onChange: zodOnChange(portDepartureIdSchema),
                                        }}
                                    >
                                        {(field) => (
                                            <SearchableCombobox
                                                id={field.name}
                                                label="Port of loading"
                                                value={field.state.value}
                                                onValueChange={(nextValue) =>
                                                    field.handleChange(nextValue)
                                                }
                                                items={portItems}
                                                error={fieldError(field.state.meta.errors)}
                                                isLoading={portsLoading}
                                                isSearching={portsFetching}
                                                searchError={portsError}
                                                onSearchTermChange={setPortSearch}
                                                placeholder="Search port of loading..."
                                                emptyMessage="No ports found."
                                                quickAddLabel="Add new port"
                                                onQuickAdd={
                                                    canCreatePort
                                                        ? () =>
                                                              setPortDialogTarget("departure")
                                                        : undefined
                                                }
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name="portDestinationId"
                                        validators={{
                                            onChange: zodOnChange(portDestinationIdSchema),
                                        }}
                                    >
                                        {(field) => (
                                            <SearchableCombobox
                                                id={field.name}
                                                label="Port of discharge"
                                                value={field.state.value}
                                                onValueChange={(nextValue) =>
                                                    field.handleChange(nextValue)
                                                }
                                                items={portItems}
                                                error={fieldError(field.state.meta.errors)}
                                                isLoading={portsLoading}
                                                isSearching={portsFetching}
                                                searchError={portsError}
                                                onSearchTermChange={setPortSearch}
                                                placeholder="Search port of discharge..."
                                                emptyMessage="No ports found."
                                                quickAddLabel="Add new port"
                                                onQuickAdd={
                                                    canCreatePort
                                                        ? () =>
                                                              setPortDialogTarget(
                                                                  "destination"
                                                              )
                                                        : undefined
                                                }
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field name="loadingInAt">
                                        {(field) => (
                                            <DatePicker
                                                label="Loading in at"
                                                id={field.name}
                                                value={field.state.value}
                                                onValueChange={(nextValue) =>
                                                    field.handleChange(nextValue)
                                                }
                                                error={fieldError(field.state.meta.errors)}
                                                placeholder="Pick loading in date"
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field name="loadingOutAt">
                                        {(field) => (
                                            <DatePicker
                                                label="Loading out at"
                                                id={field.name}
                                                value={field.state.value}
                                                onValueChange={(nextValue) =>
                                                    field.handleChange(nextValue)
                                                }
                                                error={fieldError(field.state.meta.errors)}
                                                placeholder="Pick loading out date"
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field name="eta">
                                        {(field) => (
                                            <DatePicker
                                                label="ETA"
                                                id={field.name}
                                                value={field.state.value}
                                                onValueChange={(nextValue) =>
                                                    field.handleChange(nextValue)
                                                }
                                                error={fieldError(field.state.meta.errors)}
                                                placeholder="Pick ETA"
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field name="blNumber">
                                        {(field) => (
                                            <TextField
                                                label="BL number"
                                                id={field.name}
                                                name={field.name}
                                                value={field.state.value}
                                                onChange={(e) =>
                                                    field.handleChange(e.target.value)
                                                }
                                                error={fieldError(field.state.meta.errors)}
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field name="bookingNumber">
                                        {(field) => (
                                            <div className="sm:col-span-2">
                                                <TextField
                                                    label="Booking number"
                                                    id={field.name}
                                                    name={field.name}
                                                    value={field.state.value}
                                                    onChange={(e) =>
                                                        field.handleChange(e.target.value)
                                                    }
                                                    error={fieldError(field.state.meta.errors)}
                                                />
                                            </div>
                                        )}
                                    </form.Field>

                                    <form.Field name="services">
                                        {(field) => (
                                            <div className="sm:col-span-2">
                                                <ShipmentServicesField
                                                    value={field.state.value}
                                                    onChange={(next) => field.handleChange(next)}
                                                    enabled={open}
                                                    saved={services}
                                                />
                                            </div>
                                        )}
                                    </form.Field>

                                    <form.Field name="remarks">
                                        {(field) => (
                                            <div className="sm:col-span-2">
                                                <TextField
                                                    label="Remarks"
                                                    multiline
                                                    id={field.name}
                                                    name={field.name}
                                                    value={field.state.value}
                                                    onChange={(e) =>
                                                        field.handleChange(e.target.value)
                                                    }
                                                    error={fieldError(field.state.meta.errors)}
                                                />
                                            </div>
                                        )}
                                    </form.Field>
                                </div>
                            </section>

                            <section className="space-y-4">
                                {mode === "edit" ? (
                                    <div>
                                        <h2 className="text-headline-md font-semibold">Containers</h2>
                                        <p className="text-sm text-muted-foreground">
                                            Add, change, or remove the containers on this shipment.
                                        </p>
                                    </div>
                                ) : null}
                                <form.Field name="containers">
                                    {(field) => (
                                        <ShipmentContainersField
                                            value={field.state.value}
                                            onChange={(next) => field.handleChange(next)}
                                            enabled={open}
                                        />
                                    )}
                                </form.Field>
                            </section>
                        </div>

                        <DialogFooter className="shrink-0 border-t border-[rgba(var(--mli-tint-rgb),0.4)] px-6 py-4">
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isPending}>
                                {mode === "edit"
                                    ? isPending
                                        ? "Updating..."
                                        : "Save changes"
                                    : isPending
                                      ? "Creating..."
                                      : "Add details"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <QuickAddCustomerDialog
                open={customerDialogOpen}
                onOpenChange={setCustomerDialogOpen}
                onCreated={applyCreatedCustomer}
            />
            <QuickAddShipperDialog
                open={shipperDialogOpen}
                onOpenChange={setShipperDialogOpen}
                customerId={selectedCustomerCode}
                onCreated={applyCreatedShipper}
            />
            <QuickAddVesselDialog
                open={vesselDialogOpen}
                onOpenChange={setVesselDialogOpen}
                onCreated={applyCreatedVessel}
            />
            <QuickAddPortDialog
                open={portDialogTarget !== null}
                onOpenChange={(next) => {
                    if (!next) setPortDialogTarget(null)
                }}
                onCreated={applyCreatedPort}
            />
        </div>
    )
}
