import type { BookingType, Pagination, ServiceCategory } from '@/types'

// Hóa đơn & Thanh toán (Section 16, 17)
// Backend không có bảng hóa đơn riêng: mỗi đơn đặt lịch COMPLETED là một hóa đơn.
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'ONLINE'
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED'

export interface InvoiceItem {
  /** 'service-12' hoặc 'room-3' */
  id: string
  type: 'SERVICE' | 'ROOM'
  name: string
  category: ServiceCategory | null
  staffName: string | null
  /** Dịch vụ luôn là 1, tiền phòng là số đêm */
  quantity: number
  unitPrice: number
  amount: number
}

export interface Invoice {
  bookingId: number
  /** Dạng INV-2026-00012 */
  invoiceNumber: string
  /** Lúc trả thú cưng (check-out) */
  issuedAt: string
  bookingType: BookingType
  customer: { id: number; fullName: string; email: string; phoneNumber: string | null }
  pet: { id: number; name: string; species: string; breed: string | null }
  items: InvoiceItem[]
  serviceAmount: number
  roomAmount: number
  totalAmount: number
  paymentStatus: PaymentStatus
  paymentMethod: PaymentMethod | null
  paidAt: string | null
  paymentNote: string | null
}

export interface InvoiceSummaryEntry {
  count: number
  amount: number
}

export interface InvoiceListResponse {
  data: Invoice[]
  /** Theo cùng bộ lọc nhưng KHÔNG lọc paymentStatus và không phân trang */
  summary: {
    paid: InvoiceSummaryEntry
    unpaid: InvoiceSummaryEntry
    refunded: InvoiceSummaryEntry
  }
  meta: Pagination
}

export interface GetAllInvoiceParams {
  page?: number
  limit?: number
  paymentStatus?: PaymentStatus
  paymentMethod?: PaymentMethod
  bookingType?: BookingType
  /** Tên thú cưng, tên/SĐT/email khách, hoặc mã hóa đơn */
  search?: string
  /** 'YYYY-MM-DD', theo ngày trả thú cưng (giờ VN) */
  from?: string
  to?: string
}

/** UNPAID -> PAID (bắt buộc paymentMethod) hoặc PAID -> REFUNDED */
export type UpdatePaymentDto =
  | { paymentStatus: 'PAID'; paymentMethod: PaymentMethod; paymentNote?: string }
  | { paymentStatus: 'REFUNDED'; paymentNote?: string }
