import { pethubFetch } from '@/utils/api'
import type {
  CreateReviewDto,
  GetAllReviewParams,
  Review,
  ReviewListResponse,
  ReviewStats,
} from '@/types'

export const reviewsService = {
  /** ADMIN: tất cả, STAFF: đơn mình làm, OWNER: của mình */
  getAll(params?: GetAllReviewParams) {
    return pethubFetch<ReviewListResponse>('/reviews', { query: { ...params } })
  },

  /** ADMIN only */
  getStats() {
    return pethubFetch<ReviewStats>('/reviews/stats')
  },

  /** OWNER only, đơn COMPLETED của mình, mỗi đơn 1 lần (409 nếu đã đánh giá) */
  create(dto: CreateReviewDto) {
    return pethubFetch<Review>('/reviews', { method: 'POST', body: dto })
  },

  /** ADMIN only — ẩn đánh giá (xóa mềm) */
  remove(id: number) {
    return pethubFetch<{ message: string }>(`/reviews/${id}`, { method: 'DELETE' })
  },
}
