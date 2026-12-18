import { pethubFetch } from '@/utils/api'
import type {
  GetAllInvoiceParams,
  Invoice,
  InvoiceListResponse,
  UpdatePaymentDto,
} from '@/types'

export const invoicesService = {
  /** ADMIN/STAFF xem tất cả, OWNER chỉ thấy của mình */
  getAll(params?: GetAllInvoiceParams) {
    return pethubFetch<InvoiceListResponse>('/invoices', { query: { ...params } })
  },

  /** 400 nếu đơn chưa COMPLETED */
  getByBookingId(bookingId: number) {
    return pethubFetch<Invoice>(`/invoices/${bookingId}`)
  },

  /** ADMIN/STAFF. Trả về hóa đơn sau khi cập nhật */
  updatePayment(bookingId: number, dto: UpdatePaymentDto) {
    return pethubFetch<Invoice>(`/invoices/${bookingId}/payment`, {
      method: 'PATCH',
      body: dto,
    })
  },
}
