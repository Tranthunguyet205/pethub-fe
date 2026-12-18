import { pethubFetch } from '@/utils/api'
import type { RevenueReport } from '@/types'

export const reportsService = {
  /** ADMIN only. Bỏ trống year thì backend lấy năm hiện tại (giờ VN) */
  getRevenue(year?: number) {
    return pethubFetch<RevenueReport>('/reports/revenue', { query: { year } })
  },
}
