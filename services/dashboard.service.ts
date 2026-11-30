import type {
  BusinessData,
  DashboardQueryParams,
  DashboardVoyageGroup,
  InsightsData,
  VoyageStatus,
} from "@/app/dashboard/dashboard-types"
import { apiClient } from "@/lib/api-client"

function rangeQuery(params?: DashboardQueryParams) {
  const searchParams = new URLSearchParams()
  if (params?.startDate) searchParams.set("startDate", params.startDate)
  if (params?.endDate) searchParams.set("endDate", params.endDate)
  const query = searchParams.toString()
  return query ? `?${query}` : ""
}

export const dashboardService = {
  getInsights: async (params?: DashboardQueryParams): Promise<InsightsData> =>
    apiClient.get(`/dashboard/insights${rangeQuery(params)}`),
  getBusiness: async (params?: DashboardQueryParams): Promise<BusinessData> =>
    apiClient.get(`/dashboard/business${rangeQuery(params)}`),
  getShipmentsByVoyage: async (
    voyageStatus: VoyageStatus = "ongoing"
  ): Promise<DashboardVoyageGroup[]> => {
    const query = new URLSearchParams({ voyageStatus })
    return apiClient.get(`/dashboard/shipments-by-voyage?${query.toString()}`)
  },
}
