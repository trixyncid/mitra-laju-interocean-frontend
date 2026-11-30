import { apiClient } from "@/lib/api-client"
import type { Company, CompanyChange, CompanyDetails } from "@/lib/types/company"
import type { CustomerInvoice } from "@/lib/types/customer-invoice"

export const companyService = {
  get: () => apiClient.get<Company>("/company"),
  update: (details: CompanyDetails) => apiClient.put<Company>("/company", details),
  uploadLogo: (logo: File) => {
    const form = new FormData()
    form.append("logo", logo)
    return apiClient.post<Company>("/company/logo", form)
  },
  removeLogo: () => apiClient.delete<Company>("/company/logo"),
  history: () => apiClient.get<CompanyChange[]>("/company/history"),
  /** Replace the details kept on an issued invoice with the current ones. */
  refreshInvoice: (invoiceId: string) =>
    apiClient.post<CustomerInvoice>(`/customer-invoices/${invoiceId}/company-details`, {}),
}
