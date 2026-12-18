'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useCreateReview } from '@/hooks/useReviewQueries'
import type { Booking } from '@/types'
import { getApiErrorMessage, getApiErrorStatus } from '@/utils/api'
import { formatDateVN } from '@/utils/payment'

const MAX_COMMENT = 1000
const RATING_LABELS = ['', 'Rất tệ', 'Chưa hài lòng', 'Bình thường', 'Hài lòng', 'Tuyệt vời'] as const

/** id của khung, trang lịch sử link tới `/bookings/:id#review` */
export const REVIEW_ANCHOR = 'review'

interface BookingReviewCardProps {
  booking: Pick<Booking, 'id' | 'status' | 'review'> & { pet?: { name: string } | null }
}

/**
 * Khung đánh giá ở trang chi tiết đơn (OWNER). Chỉ hiện khi đơn COMPLETED.
 * - Chưa đánh giá → form chọn sao + nhận xét.
 * - Đã đánh giá → hiện lại đánh giá. Mỗi đơn chỉ được đánh giá 1 lần, không sửa.
 * - Đánh giá đã bị cửa hàng ẩn → báo đã ẩn, không cho đánh giá lại.
 */
export function BookingReviewCard({ booking }: BookingReviewCardProps) {
  const sectionRef = useRef<HTMLDivElement>(null)

  // Link `#review` từ trang lịch sử: khung này chỉ xuất hiện sau khi tải xong đơn,
  // nên trình duyệt không tự cuộn tới được — cuộn thủ công khi khung đã vào DOM.
  useEffect(() => {
    if (window.location.hash === `#${REVIEW_ANCHOR}`) {
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [])

  if (booking.status !== 'COMPLETED') return null

  return (
    <div
      id={REVIEW_ANCHOR}
      ref={sectionRef}
      className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft space-y-3 scroll-mt-24"
    >
      <h3 className="font-bold text-sm text-slate-900">Đánh giá dịch vụ</h3>
      {booking.review ? (
        <SubmittedReview review={booking.review} />
      ) : (
        <ReviewForm bookingId={booking.id} petName={booking.pet?.name} />
      )}
    </div>
  )
}

function Stars({ rating, size = 'text-xl' }: { rating: number; size?: string }) {
  return (
    <span className={size} aria-label={`${rating} sao`}>
      <span className="text-amber-400">{'★'.repeat(rating)}</span>
      <span className="text-slate-200">{'★'.repeat(5 - rating)}</span>
    </span>
  )
}

function SubmittedReview({ review }: { review: NonNullable<Booking['review']> }) {
  if (review.isDelete) {
    return (
      <p className="text-xs text-slate-500">
        Đánh giá của bạn cho đơn này đã được cửa hàng ẩn. Nếu có thắc mắc, vui lòng liên hệ cửa hàng.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Stars rating={review.rating} />
        <span className="text-xs font-semibold text-slate-600">{RATING_LABELS[review.rating]}</span>
        <span className="text-xs text-slate-400">· {formatDateVN(review.createdAt)}</span>
      </div>
      {review.comment && (
        <p className="text-sm text-slate-700 italic bg-slate-50 p-3 rounded-xl border border-slate-100">
          &quot;{review.comment}&quot;
        </p>
      )}
      <p className="text-[11px] text-slate-400">Cảm ơn bạn đã đánh giá! Mỗi đơn chỉ được đánh giá một lần.</p>
    </div>
  )
}

function ReviewForm({ bookingId, petName }: { bookingId: number; petName?: string }) {
  const createReview = useCreateReview()
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const shownRating = hovered || rating

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rating) {
      setErrorMessage('Vui lòng chọn số sao.')
      return
    }
    setErrorMessage('')
    try {
      // Thành công: hook làm mới đơn → booking.review có giá trị → khung tự đổi sang SubmittedReview
      await createReview.mutateAsync({ bookingId, rating, comment: comment.trim() || undefined })
    } catch (err) {
      setErrorMessage(
        getApiErrorStatus(err) === 409
          ? 'Đơn này đã được đánh giá trước đó.'
          : getApiErrorMessage(err, 'Không gửi được đánh giá, vui lòng thử lại.'),
      )
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-sm text-slate-600">
        {petName ? `Bé ${petName}` : 'Bé'} thấy thế nào sau lần chăm sóc này?
      </p>

      <div className="flex items-center gap-3">
        <div className="flex" onMouseLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHovered(star)}
              aria-label={`${star} sao`}
              aria-pressed={rating === star}
              className={`text-3xl px-0.5 leading-none cursor-pointer transition-transform hover:scale-110 ${
                star <= shownRating ? 'text-amber-400' : 'text-slate-200'
              }`}
            >
              ★
            </button>
          ))}
        </div>
        <span className="text-xs font-semibold text-slate-600 min-w-24">
          {shownRating ? RATING_LABELS[shownRating] : 'Chọn số sao'}
        </span>
      </div>

      <div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={MAX_COMMENT}
          rows={3}
          placeholder="Chia sẻ thêm về trải nghiệm của bé (không bắt buộc)"
          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500 resize-none"
        />
        <div className="text-right text-[10px] text-slate-400">
          {comment.length}/{MAX_COMMENT}
        </div>
      </div>

      {errorMessage && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{errorMessage}</div>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-slate-400">Mỗi đơn chỉ được đánh giá một lần và không sửa được.</p>
        <button
          type="submit"
          // isSuccess: đã gửi xong nhưng đơn chưa tải lại → khóa để không gửi trùng (sẽ dính 409)
          disabled={createReview.isPending || createReview.isSuccess}
          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs shadow-soft transition-all cursor-pointer"
        >
          {createReview.isPending || createReview.isSuccess ? 'Đang gửi...' : 'Gửi đánh giá'}
        </button>
      </div>
    </form>
  )
}
