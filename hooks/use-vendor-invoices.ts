import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  vendorInvoiceService,
  type VendorInvoiceBreakdownInput,
  type VendorInvoiceBreakdownListParams,
  type VendorInvoiceListParams,
  type CreateVendorInvoiceInput,
  type UpdateVendorInvoiceInput,
} from "@/services/vendor-invoice.service"
import { costingKeys, vendorInvoiceKeys, shipmentKeys } from "@/lib/query-keys"
import { toast } from "sonner"

export const useVendorInvoices = (params: VendorInvoiceListParams, enabled = true) => {
  return useQuery({
    queryKey: vendorInvoiceKeys.list(params),
    queryFn: () => vendorInvoiceService.getAll(params),
    enabled,
  })
}

export const useVendorInvoiceBreakdowns = (
  params: VendorInvoiceBreakdownListParams,
  enabled = true
) => {
  return useQuery({
    queryKey: vendorInvoiceKeys.breakdownList(params),
    queryFn: () => vendorInvoiceService.getBreakdowns(params),
    enabled,
  })
}

export const useVendorInvoiceById = (id: string) => {
  return useQuery({
    queryKey: vendorInvoiceKeys.detail(id),
    queryFn: () => vendorInvoiceService.getById(id),
    enabled: !!id,
  })
}

function invalidateVendorInvoice(
  queryClient: ReturnType<typeof useQueryClient>,
  vendorInvoiceId?: string
) {
  queryClient.invalidateQueries({ queryKey: vendorInvoiceKeys.all })
  if (vendorInvoiceId) {
    queryClient.invalidateQueries({ queryKey: vendorInvoiceKeys.detail(vendorInvoiceId) })
  }
  queryClient.invalidateQueries({ queryKey: shipmentKeys.all })
  queryClient.invalidateQueries({ queryKey: costingKeys.all })
}

export const useCreateVendorInvoice = () => {
  const queryClient = useQueryClient()

  return useMutation({
    // The create endpoint has no status field, so a paid invoice is marked paid right after.
    mutationFn: async ({ paid, ...vendorInvoice }: CreateVendorInvoiceInput & { paid?: boolean }) => {
      const created = await vendorInvoiceService.create(vendorInvoice)
      if (!paid) return created
      return vendorInvoiceService.update(created.id, { status: "PAID", paymentDate: vendorInvoice.paymentDate ?? null })
    },
    onSuccess: () => {
      invalidateVendorInvoice(queryClient)
      toast.success("Vendor invoice created")
    },
  })
}

export const useUpdateVendorInvoice = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, vendorInvoice }: { id: string; vendorInvoice: UpdateVendorInvoiceInput }) =>
      vendorInvoiceService.update(id, vendorInvoice),
    onSuccess: (_data, { id }) => {
      invalidateVendorInvoice(queryClient, id)
      toast.success("Vendor invoice updated")
    },
  })
}

export const useDeleteVendorInvoice = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => vendorInvoiceService.delete(id),
    onSuccess: () => {
      invalidateVendorInvoice(queryClient)
      toast.success("Vendor invoice deleted")
    },
  })
}

export const useCreateVendorInvoiceBreakdown = (vendorInvoiceId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (breakdown: VendorInvoiceBreakdownInput) =>
      vendorInvoiceService.createBreakdown(vendorInvoiceId, breakdown),
    onSuccess: () => {
      invalidateVendorInvoice(queryClient, vendorInvoiceId)
      toast.success("Charge added")
    },
  })
}

export const useUpdateVendorInvoiceBreakdown = (vendorInvoiceId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      breakdownId,
      breakdown,
    }: {
      breakdownId: string
      breakdown: Partial<VendorInvoiceBreakdownInput>
    }) => vendorInvoiceService.updateBreakdown(vendorInvoiceId, breakdownId, breakdown),
    onSuccess: () => {
      invalidateVendorInvoice(queryClient, vendorInvoiceId)
      toast.success("Charge updated")
    },
  })
}

export const useDeleteVendorInvoiceBreakdown = (vendorInvoiceId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (breakdownId: string) =>
      vendorInvoiceService.deleteBreakdown(vendorInvoiceId, breakdownId),
    onSuccess: () => {
      invalidateVendorInvoice(queryClient, vendorInvoiceId)
      toast.success("Charge removed")
    },
  })
}

export const useCreateVendorInvoiceAttachment = (vendorInvoiceId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (attachment: FormData) =>
      vendorInvoiceService.createAttachment(vendorInvoiceId, attachment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vendorInvoiceKeys.detail(vendorInvoiceId) })
      toast.success("Document uploaded")
    },
  })
}

export const useUpdateVendorInvoiceAttachment = (vendorInvoiceId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, attachmentName }: { id: string; attachmentName: string }) =>
      vendorInvoiceService.updateAttachment(vendorInvoiceId, id, { attachmentName }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vendorInvoiceKeys.detail(vendorInvoiceId) })
      toast.success("Document updated")
    },
  })
}

export const useDeleteVendorInvoiceAttachment = (vendorInvoiceId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      vendorInvoiceService.deleteAttachment(vendorInvoiceId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vendorInvoiceKeys.detail(vendorInvoiceId) })
      toast.success("Document deleted")
    },
  })
}
