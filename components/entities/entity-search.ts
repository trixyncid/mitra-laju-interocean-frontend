import type { EntityType } from "@/lib/entities"
import { containerSizesService, containerTypesService } from "@/services/container-lookups.service"
import { costingService } from "@/services/costing.service"
import { customerInvoiceService } from "@/services/customer-invoice.service"
import { customersService } from "@/services/customers.service"
import { portsService } from "@/services/ports.service"
import { rolesService } from "@/services/roles.service"
import { salesService } from "@/services/sales.service"
import { sellingLineService } from "@/services/selling-line.service"
import { servicesService } from "@/services/services.service"
import { shipmentsService } from "@/services/shipments.service"
import { usersService } from "@/services/users.service"
import { vendorInvoiceService } from "@/services/vendor-invoice.service"
import { vendorsService } from "@/services/vendors.service"
import { vesselsService } from "@/services/vessels.service"

export type SearchHit = { id: string; title: string; subtitle?: string }

const PAGE = { page: 1, pageSize: 5 } as const

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ")

/** One search per record type, using each list's own server search. */
export const ENTITY_SEARCH: Partial<Record<EntityType, (search: string) => Promise<SearchHit[]>>> = {
  shipment: async (search) =>
    (await shipmentsService.getAll({ ...PAGE, search })).items.flatMap((s) => {
      const op = s.shipmentOperational
      const vessel = op?.vessel ? `${op.vessel.vesselName} v. ${op.vessel.voyageNumber}` : null
      return s.id
        ? [{ id: s.id, title: join(s.customerCode?.customerName, vessel) || "Shipment", subtitle: join(op?.bookingNumber, op?.blNumber, s.status) }]
        : []
    }),
  sales: async (search) =>
    (await salesService.getAll({ ...PAGE, search })).items.map((s) => ({
      id: s.id,
      title: s.salesNumber,
      subtitle: s.customer?.customerName ?? undefined,
    })),
  costing: async (search) =>
    (await costingService.getAll({ ...PAGE, search })).items.map((c) => ({
      id: c.id,
      title: c.costingDescription ?? "Cost",
      subtitle: join(c.vendor?.vendorName, c.sales?.salesNumber),
    })),
  selling: async (search) =>
    (await sellingLineService.getAll({ ...PAGE, search })).items.map((s) => ({
      id: s.id,
      title: s.sellingDescription,
      subtitle: join(s.sales?.salesNumber, s.sales?.customer?.customerName),
    })),
  customerInvoice: async (search) =>
    (await customerInvoiceService.getAll({ ...PAGE, search })).items.map((i) => ({
      id: i.id,
      title: i.customerInvoiceNumber,
      subtitle: join(i.sales?.customer?.customerName, i.sales?.salesNumber),
    })),
  vendorInvoice: async (search) =>
    (await vendorInvoiceService.getAll({ ...PAGE, search })).items.map((i) => ({
      id: i.id,
      title: i.vendorInvoiceNumber,
      subtitle: i.vendor?.vendorName ?? undefined,
    })),
  customer: async (search) =>
    (await customersService.getAll({ ...PAGE, search })).items.flatMap((c) =>
      c.id ? [{ id: c.id, title: c.customerName, subtitle: c.customerCode }] : []
    ),
  vendor: async (search) =>
    (await vendorsService.getAll({ ...PAGE, search })).items.flatMap((v) =>
      v.id ? [{ id: v.id, title: v.vendorName, subtitle: v.vendorCode }] : []
    ),
  port: async (search) =>
    (await portsService.getAll({ ...PAGE, search })).items.flatMap((p) =>
      p.id ? [{ id: p.id, title: p.portName, subtitle: p.portCountry }] : []
    ),
  vessel: async (search) =>
    (await vesselsService.getAll({ ...PAGE, search })).items.flatMap((v) =>
      v.id ? [{ id: v.id, title: `${v.vesselName} v. ${v.voyageNumber}` }] : []
    ),
  service: async (search) =>
    (await servicesService.getAll({ ...PAGE, search })).items.flatMap((s) =>
      s.id ? [{ id: s.id, title: s.serviceName, subtitle: s.serviceCode }] : []
    ),
  containerSize: async (search) =>
    (await containerSizesService.getAll({ ...PAGE, search })).items.flatMap((c) => (c.id ? [{ id: c.id, title: c.name }] : [])),
  containerType: async (search) =>
    (await containerTypesService.getAll({ ...PAGE, search })).items.flatMap((c) => (c.id ? [{ id: c.id, title: c.name }] : [])),
  user: async (search) =>
    (await usersService.getAll({ ...PAGE, search })).items.map((u) => ({ id: u.id, title: u.name, subtitle: u.email })),
  role: async (search) =>
    (await rolesService.getAll({ ...PAGE, search })).items.map((r) => ({ id: r.id, title: r.name, subtitle: r.slug })),
}
