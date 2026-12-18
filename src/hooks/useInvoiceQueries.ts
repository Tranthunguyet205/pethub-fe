import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { invoicesService } from '@/services/invoices.service'
import { bookingKeys } from './useBookingQueries'
import { dashboardKeys } from './useDashboardQueries'
import { reportKeys } from './useReportQueries'
import type { GetAllInvoiceParams, UpdatePaymentDto } from '@/types'

export const invoiceKeys = {
  all: ['invoices'] as const,
  list: (params?: GetAllInvoiceParams) => ['invoices', 'list', params] as const,
  detail: (bookingId: number) => ['invoices', 'detail', bookingId] as const,
}

export function useInvoices(params?: GetAllInvoiceParams) {
  return useQuery({
    queryKey: invoiceKeys.list(params),
    queryFn: () => invoicesService.getAll(params),
    // Giữ trang cũ trên màn hình trong lúc tải trang mới / bộ lọc mới
    placeholderData: keepPreviousData,
  })
}

export function useInvoice(bookingId: number | null) {
  return useQuery({
    queryKey: invoiceKeys.detail(bookingId ?? 0),
    queryFn: () => invoicesService.getByBookingId(bookingId!),
    enabled: bookingId !== null,
  })
}

/**
 * Ghi nhận thanh toán / hoàn tiền. Hoàn tiền làm đơn rời khỏi doanh thu,
 * nên phải làm mới cả báo cáo, dashboard và danh sách đơn (cột paymentStatus).
 */
export function useUpdatePayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ bookingId, dto }: { bookingId: number; dto: UpdatePaymentDto }) =>
      invoicesService.updatePayment(bookingId, dto),
    onSuccess: (invoice) => {
      queryClient.setQueryData(invoiceKeys.detail(invoice.bookingId), invoice)
      queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: reportKeys.all })
      queryClient.invalidateQueries({ queryKey: dashboardKeys.stats })
      queryClient.invalidateQueries({ queryKey: bookingKeys.all })
    },
  })
}
