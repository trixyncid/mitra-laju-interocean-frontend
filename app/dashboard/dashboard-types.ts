export type ShipmentType = "EXPORT" | "IMPORT" | "DOMESTIC"

export const SHIPMENT_TYPES: ShipmentType[] = ["EXPORT", "IMPORT", "DOMESTIC"]

export interface DashboardQueryParams {
  startDate?: string
  endDate?: string
}

export type VoyageStatus = "draft" | "backup" | "ongoing" | "finished"

export interface DashboardVoyageContainer {
  containerNumber: string | null
  sealNumber: string | null
  containerSize: { name: string } | null
  containerType: { name: string } | null
}

export interface DashboardVoyageShipment {
  id: string
  shipmentType: ShipmentType
  customerName: string
  customerCode: string
  customerShipper: string | null
  portDeparture: string | null
  portDestination: string | null
  bookingNumber: string | null
  blNumber: string | null
  /** Service lines; `vendor` is "Name (CODE)". */
  services: { serviceName: string; vendor: string | null }[]
  remarks: string | null
  containers: DashboardVoyageContainer[]
}

export interface DashboardVoyageGroup {
  vesselId: string
  vesselName: string
  voyageNumber: string
  etd: string | null
  shipments: DashboardVoyageShipment[]
}

/** Before-tax totals for the sales jobs created in a period. */
export interface BusinessTotals {
  jobs: number
  revenue: string
  cost: string
  profit: string
  /** Percent of revenue, null when there is no revenue. */
  margin: number | null
  /** TEU moved by the jobs' shipments. */
  teu: number
  /** Profit per TEU; null when the jobs moved no containers. */
  profitPerTeu: string | null
}

export type BusinessJobHealth = "healthy" | "thin" | "loss" | "nothing"

export interface BusinessAgingBucket {
  key: string
  label: string
  invoices: number
  amount: string
}

export interface BusinessData {
  generatedAt: string
  /** False until anyone records a costing, selling or invoice. */
  hasFinancialData: boolean
  range: { start: string; end: string }
  profit: {
    current: BusinessTotals
    previous: BusinessTotals
    trend: {
      granularity: "week" | "month"
      points: { start: string; jobs: number; revenue: string; cost: string; profit: string }[]
    }
    health: {
      counts: Record<BusinessJobHealth, number>
      needsReview: {
        id: string
        salesNumber: string
        customerName: string | null
        health: BusinessJobHealth
        profit: string
        margin: number | null
      }[]
    }
    customers: {
      customerId: string
      customerName: string
      customerCode: string
      jobs: number
      revenue: string
      profit: string
      margin: number | null
    }[]
  } | null
  receivables: {
    outstanding: string
    invoices: number
    aging: BusinessAgingBucket[]
    billed: string
    billedInvoices: number
    collected: string
    collectedInvoices: number
    averageDaysToCollect: number | null
  } | null
  payables: {
    outstanding: string
    invoices: number
    aging: BusinessAgingBucket[]
    paid: string
    paidInvoices: number
  } | null
  attention: {
    costsNotCharged: { count: number; amount: string } | null
    readyToBill: { count: number; amount: string } | null
    finishedNotInvoiced: number | null
    unmatchedVendorLines: { lines: number; amount: string } | null
    looseCostings: number | null
    looseSellings: number | null
    costsWithoutVendorBill: { count: number; amount: string } | null
  }
}

export interface VolumeTotals {
  shipments: number
  containers: number
  teu: number
  customers: number
}

export type ByShipmentType = Record<ShipmentType, number>

export type AttentionKey =
  | "notOnSalesJob"
  | "overdueArrivals"
  | "staleDrafts"
  | "missingEta"
  | "missingBooking"
  | "missingBl"
  | "noContainers"
  | "noDocuments"

export interface AttentionShipment {
  id: string
  reference: string
  customerName: string
  status: ShipmentStatusKey
  createdAt: string
}

export type ShipmentStatusKey = "DRAFT" | "BACKUP" | "ONGOING" | "FINISHED"

/** `/dashboard/insights`: volume, growth, customers, lanes, partners and what needs action. */
export interface InsightsData {
  generatedAt: string
  range: { start: string; end: string }
  previousRange: { start: string; end: string }
  headline: { current: VolumeTotals; previous: VolumeTotals }
  /** Last 12 months ending with the timeframe's last month. */
  trend: { month: string; shipments: ByShipmentType; teu: ByShipmentType }[]
  customers: {
    totalTeu: number
    top1Share: number
    top5Share: number
    top: {
      customerId: string
      customerName: string
      customerCode: string
      shipments: number
      teu: number
      previousTeu: number
      share: number
    }[]
    newCustomers: {
      count: number
      items: { customerId: string; customerName: string; customerCode: string; firstShipmentAt: string; shipments: number; teu: number }[]
    }
    atRisk: {
      count: number
      items: {
        customerId: string
        customerName: string
        customerCode: string
        shipmentsInYear: number
        lastShipmentAt: string
        daysSince: number
        usualGapDays: number
      }[]
    }
  }
  lanes: {
    routes: {
      from: string | null
      fromCountry: string | null
      to: string | null
      toCountry: string | null
      shipments: number
      teu: number
      share: number
    }[]
    markets: {
      countries: number
      totalTeu: number
      items: { country: string; exportTeu: number; importTeu: number; shipments: number; teu: number; share: number }[]
    }
  }
  partners: {
    serviceCode: string
    serviceName: string
    total: number
    unassigned: number
    vendorCount: number
    topShare: number
    vendors: { vendorId: string; vendorName: string; shipments: number; share: number }[]
    otherShipments: number
  }[]
  attention: {
    staleDraftDays: number
    finishedNotOnSalesJob: number
    items: { key: AttentionKey; count: number; sample: AttentionShipment[] }[]
  }
}
