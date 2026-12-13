import { useQuery } from '@tanstack/react-query'
import { dashboardService } from '@/services/dashboard.service'

export const dashboardKeys = {
  stats: ['dashboard', 'stats'] as const,
}

/**
 * Số liệu gộp từ đơn, phòng và dịch vụ nên mutation ở các trang khác không
 * invalidate được hết. staleTime 0 để mỗi lần vào trang đều lấy số mới.
 */
export function useDashboardStats() {
  return useQuery({
    queryKey: dashboardKeys.stats,
    queryFn: () => dashboardService.getStats(),
    staleTime: 0,
  })
}
