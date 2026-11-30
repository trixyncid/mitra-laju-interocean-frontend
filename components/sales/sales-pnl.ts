import { THIN_MARGIN_PERCENT } from "@/components/sellings/selling-margin"
import type { Sales } from "@/lib/types/sales"
import { vendorInvoiceLineGross } from "@/lib/utils"

/** "nothing" = no sellings yet, so there is no revenue to measure against. */
export type JobState = "nothing" | "healthy" | "thin" | "loss"

/**
 * Job profit before tax: sellings (revenue) minus costings (cost). VAT passes
 * through and PPH 23 is withheld, so neither counts, as on a single selling.
 */
export function salesPnl(sales: Pick<Sales, "costings" | "sellings">) {
  const revenue = sales.sellings.reduce((sum, selling) => sum + vendorInvoiceLineGross(selling), 0)
  const cost = sales.costings.reduce((sum, costing) => sum + vendorInvoiceLineGross(costing), 0)
  const margin = revenue - cost
  const percent = revenue > 0 ? (margin / revenue) * 100 : 0
  // Costs not yet charged on through any selling line.
  const unbilled = sales.costings.filter((costing) => !costing.sellingId)
  const state: JobState =
    sales.sellings.length === 0 ? "nothing" : margin < 0 ? "loss" : percent < THIN_MARGIN_PERCENT ? "thin" : "healthy"
  return { revenue, cost, margin, percent, state, unbilled }
}

export const JOB_STATE_LABEL: Record<JobState, string> = {
  nothing: "No sellings yet",
  healthy: "Healthy margin",
  thin: "Thin margin",
  loss: "Running at a loss",
}
