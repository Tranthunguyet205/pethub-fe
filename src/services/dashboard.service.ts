import { pethubFetch } from '@/utils/api'
import type { DashboardStats } from '@/types'

export const dashboardService = {
  /** Số liệu tổng quan vận hành (Admin Only) */
  getStats() {
    return pethubFetch<DashboardStats>('/dashboard/stats')
  },
}
