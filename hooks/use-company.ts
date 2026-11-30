import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { companyKeys, customerInvoiceKeys } from "@/lib/query-keys"
import type { Company } from "@/lib/types/company"
import { companyService } from "@/services/company.service"

/** The company details every invoice prints. The logo link expires after 5 minutes, so refresh before then. */
export function useCompany() {
  return useQuery({ queryKey: companyKeys.detail(), queryFn: companyService.get, staleTime: 4 * 60_000 })
}

export function useCompanyHistory(enabled = true) {
  return useQuery({ queryKey: companyKeys.history(), queryFn: companyService.history, enabled })
}

function useCompanyMutation<V>(mutationFn: (value: V) => Promise<Company>, message: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (company) => {
      queryClient.setQueryData(companyKeys.detail(), company)
      queryClient.invalidateQueries({ queryKey: companyKeys.history() })
      toast.success(message)
    },
  })
}

export const useUpdateCompany = () => useCompanyMutation(companyService.update, "Company details saved")
export const useUploadCompanyLogo = () => useCompanyMutation(companyService.uploadLogo, "Logo updated")
export const useRemoveCompanyLogo = () => useCompanyMutation(() => companyService.removeLogo(), "Back to the standard logo")

export function useRefreshInvoiceCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: companyService.refreshInvoice,
    onSuccess: (invoice) => {
      queryClient.setQueryData(customerInvoiceKeys.detail(invoice.id), invoice)
      queryClient.invalidateQueries({ queryKey: customerInvoiceKeys.all })
      toast.success("This invoice now uses the current company details")
    },
  })
}
