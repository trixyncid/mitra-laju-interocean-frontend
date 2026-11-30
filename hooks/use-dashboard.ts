import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { DashboardQueryParams } from "@/app/dashboard/dashboard-types"
import { dashboardService } from "@/services/dashboard.service"

/** Volume, growth, customers, lanes, partners and attention items for the overview. */
export const useDashboardInsights = (params?: DashboardQueryParams) => {
  return useQuery({
    queryKey: ["dashboard", "insights", params?.startDate, params?.endDate],
    queryFn: () => dashboardService.getInsights(params),
    // Keep the last timeframe on screen while the next one loads (no skeleton flash).
    placeholderData: keepPreviousData,
  })
}

/** Profit, cash and money leaks for the overview. */
export const useBusinessOverview = (params?: DashboardQueryParams, enabled = true) => {
  return useQuery({
    queryKey: ["dashboard", "business", params?.startDate, params?.endDate],
    queryFn: () => dashboardService.getBusiness(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}
