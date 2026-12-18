import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reviewsService } from '@/services/reviews.service'
import { bookingKeys } from './useBookingQueries'
import type { CreateReviewDto, GetAllReviewParams } from '@/types'

export const reviewKeys = {
  all: ['reviews'] as const,
  list: (params?: GetAllReviewParams) => ['reviews', 'list', params] as const,
  stats: ['reviews', 'stats'] as const,
}

export function useReviews(params?: GetAllReviewParams) {
  return useQuery({
    queryKey: reviewKeys.list(params),
    queryFn: () => reviewsService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

/** ADMIN only */
export function useReviewStats() {
  return useQuery({
    queryKey: reviewKeys.stats,
    queryFn: () => reviewsService.getStats(),
  })
}

/**
 * OWNER đánh giá đơn đã hoàn thành.
 * Đơn trả về field `review`, nên làm mới cả danh sách / chi tiết đơn — kể cả khi lỗi 409
 * (đơn đã được đánh giá ở tab khác) để form tự đổi sang hiện đánh giá đã có.
 */
export function useCreateReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateReviewDto) => reviewsService.create(dto),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: reviewKeys.all })
      queryClient.invalidateQueries({ queryKey: bookingKeys.all })
    },
  })
}

/** ADMIN ẩn đánh giá */
export function useDeleteReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => reviewsService.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reviewKeys.all }),
  })
}
