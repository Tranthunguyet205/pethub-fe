import type { PaymentMethod } from '@/types'

/**
 * GET /reports/revenue?year= (ADMIN)
 * Doanh thu tính giống Dashboard: đơn COMPLETED, chưa hoàn tiền, theo ngày trả thú cưng (giờ VN).
 * Gồm cả đơn chưa ghi nhận thanh toán (UNPAID).
 */
export interface RevenueBucket {
  revenue: number
  completedBookings: number
  groomingRevenue: number
  boardingRevenue: number
}

export interface RevenueReport {
  year: number
  totals: RevenueBucket & {
    averageOrderValue: number
    paidRevenue: number
    unpaidRevenue: number
  }
  previousYear: {
    revenue: number
    /** null khi năm trước không có doanh thu */
    changePercent: number | null
  }
  /** Luôn đủ 12 phần tử, month từ 1 đến 12 */
  months: (RevenueBucket & { month: number })[]
  /** Chỉ tính đơn đã PAID */
  byPaymentMethod: { method: PaymentMethod; count: number; amount: number }[]
}
