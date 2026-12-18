import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { reportsService } from '@/services/reports.service'

export const reportKeys = {
  all: ['reports'] as const,
  revenue: (year: number) => ['reports', 'revenue', year] as const,
}

/**
 * Giống dashboard: số gộp từ nhiều đơn, mutation ở trang đơn không invalidate hết
 * được, nên staleTime 0 để mỗi lần vào trang đều lấy số mới.
 */
export function useRevenueReport(year: number) {
  return useQuery({
    queryKey: reportKeys.revenue(year),
    queryFn: () => reportsService.getRevenue(year),
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
}
