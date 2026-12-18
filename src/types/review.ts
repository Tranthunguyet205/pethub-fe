import type { BookingType, Pagination } from '@/types'

// Đánh giá (Section 19) — mỗi đơn COMPLETED được chủ nuôi đánh giá 1 lần
export interface Review {
  id: number
  /** 1 đến 5 */
  rating: number
  comment: string | null
  createdAt: string
  bookingId: number
  bookingType: BookingType
  owner: { id: number; fullName: string; avatarUrl: string | null }
  pet: {
    id: number
    name: string
    species: string
    breed: string | null
    avatarUrl: string | null
  }
  /** Dịch vụ khách mua trong đơn (không gồm check-in/out, xếp phòng) */
  services: { id: number; name: string }[]
  staffs: { id: number; fullName: string }[]
}

export interface ReviewListResponse {
  data: Review[]
  summary: {
    total: number
    /** null khi không có đánh giá nào khớp bộ lọc */
    averageRating: number | null
  }
  meta: Pagination
}

export interface GetAllReviewParams {
  page?: number
  limit?: number
  rating?: number
  bookingId?: number
  serviceId?: number
  staffId?: number
  /** Tên khách, tên thú cưng hoặc nội dung nhận xét */
  search?: string
}

export interface CreateReviewDto {
  bookingId: number
  rating: number
  comment?: string
}

/** Một đánh giá tính cho MỌI dịch vụ / nhân viên trong đơn đó */
export interface ReviewRatingGroup {
  reviewCount: number
  averageRating: number
}

/** GET /reviews/stats (ADMIN) */
export interface ReviewStats {
  totalReviews: number
  averageRating: number | null
  distribution: Record<'1' | '2' | '3' | '4' | '5', number>
  byService: (ReviewRatingGroup & { serviceId: number; name: string })[]
  byStaff: (ReviewRatingGroup & { staffId: number; fullName: string })[]
}
