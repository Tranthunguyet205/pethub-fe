'use client'

import React, { useState } from 'react'
import { useDeleteReview, useReviewStats, useReviews } from '@/hooks/useReviewQueries'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { SimplePagination } from '@/components/common/SimplePagination'
import type { ReviewStats } from '@/types'
import { formatDateVN } from '@/utils/payment'
import { getApiErrorMessage } from '@/utils/api'

const PAGE_SIZE = 10
const RATING_FILTERS = [5, 4, 3, 2, 1] as const
/** Số dòng hiện ở hai bảng xếp hạng */
const TOP_LIMIT = 5

const Stars = ({ rating }: { rating: number }) => (
  <span className="text-sm tracking-tight" aria-label={`${rating} sao`}>
    <span className="text-amber-500">{'★'.repeat(rating)}</span>
    <span className="text-slate-200">{'★'.repeat(5 - rating)}</span>
  </span>
)

function RankingTable({
  title,
  rows,
  emptyText,
}: {
  title: string
  rows: { id: number; name: string; reviewCount: number; averageRating: number }[]
  emptyText: string
}) {
  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-soft space-y-3">
      <h3 className="font-bold text-slate-900 text-sm font-display">{title}</h3>
      <table className="w-full text-left text-xs text-slate-600">
        <tbody className="divide-y divide-slate-100">
          {rows.slice(0, TOP_LIMIT).map((row) => (
            <tr key={row.id}>
              <td className="py-2 font-medium text-slate-800">{row.name}</td>
              <td className="py-2 text-right whitespace-nowrap text-slate-400">{row.reviewCount} đánh giá</td>
              <td className="py-2 pl-3 text-right whitespace-nowrap font-bold text-amber-600">
                ★ {row.averageRating.toFixed(1)}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td className="py-4 text-center text-slate-400">{emptyText}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function StatsPanel({ stats, placeholder }: { stats?: ReviewStats; placeholder: string }) {
  const total = stats?.totalReviews ?? 0
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-soft space-y-3">
        <div className="flex items-end gap-3">
          <span className="text-4xl font-extrabold font-display text-amber-500">
            {stats?.averageRating?.toFixed(1) ?? placeholder}
          </span>
          <span className="text-xs text-slate-500 pb-1.5">
            / 5 · {stats ? `${total} đánh giá` : ''}
          </span>
        </div>
        <div className="space-y-1.5">
          {RATING_FILTERS.map((star) => {
            const count = stats?.distribution[String(star) as '1'] ?? 0
            return (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-6 text-slate-500 font-semibold">{star}★</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: total ? `${(count / total) * 100}%` : 0 }}
                  />
                </div>
                <span className="w-6 text-right text-slate-400">{count}</span>
              </div>
            )
          })}
        </div>
      </div>

      <RankingTable
        title="Theo dịch vụ"
        rows={(stats?.byService ?? []).map((s) => ({ ...s, id: s.serviceId }))}
        emptyText={stats ? 'Chưa có đánh giá.' : placeholder}
      />
      <RankingTable
        title="Theo nhân viên"
        rows={(stats?.byStaff ?? []).map((s) => ({ ...s, id: s.staffId, name: s.fullName }))}
        emptyText={stats ? 'Chưa có đánh giá.' : placeholder}
      />
    </div>
  )
}

export default function AdminReviewsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState<number | null>(null)
  const [confirmHideId, setConfirmHideId] = useState<number | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  const debouncedSearch = useDebouncedValue(search.trim())

  const statsQuery = useReviewStats()
  const { data, isLoading, isError, isFetching, refetch } = useReviews({
    page,
    limit: PAGE_SIZE,
    rating: ratingFilter ?? undefined,
    search: debouncedSearch || undefined,
  })
  const deleteReview = useDeleteReview()

  const reviews = data?.data ?? []
  const meta = data?.meta

  // Ẩn đánh giá cuối cùng của trang cuối thì lùi về trang trước.
  // Chỉnh state ngay trong render (không dùng effect) để không vẽ một khung trống trước.
  if (meta && meta.totalPages > 0 && page > meta.totalPages) setPage(meta.totalPages)

  const handleHide = async (id: number) => {
    setErrorMessage('')
    try {
      await deleteReview.mutateAsync(id)
      setConfirmHideId(null)
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, 'Không ẩn được đánh giá'))
    }
  }

  const loadFailed = isError || statsQuery.isError

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900">
          Quản lý Đánh giá & Phản hồi (Reviews & Ratings)
        </h1>
        <p className="text-xs text-slate-500">
          Chủ nuôi đánh giá sau khi đơn hoàn thành. Một đánh giá được tính cho mọi dịch vụ và nhân viên của đơn đó.
        </p>
      </div>

      {loadFailed && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
          <span>⚠️ Không tải được dữ liệu đánh giá.</span>
          <button
            type="button"
            onClick={() => {
              refetch()
              statsQuery.refetch()
            }}
            className="font-bold underline cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      <StatsPanel stats={statsQuery.data} placeholder={statsQuery.isLoading ? '…' : '—'} />

      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Tìm theo khách, thú cưng, nội dung..."
            className="w-full sm:w-72 px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-purple-500"
          />
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs overflow-x-auto">
            {[null, ...RATING_FILTERS].map((star) => (
              <button
                key={star ?? 'all'}
                type="button"
                onClick={() => {
                  setRatingFilter(star)
                  setPage(1)
                }}
                className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-all ${
                  ratingFilter === star ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {star === null ? 'Tất cả' : `${star}★`}
              </button>
            ))}
          </div>
        </div>

        {errorMessage && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{errorMessage}</div>
        )}

        <div className={`space-y-3 transition-opacity ${isFetching && !isLoading ? 'opacity-60' : ''}`}>
          {reviews.map((r) => (
            <div key={r.id} className="rounded-2xl p-5 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 text-sm">{r.owner.fullName}</span>
                  <span className="text-slate-500">
                    {' '}
                    • Đánh giá cho bé{' '}
                    <strong className="text-slate-700">
                      {r.pet.name}
                      {r.pet.breed ? ` (${r.pet.breed})` : ''}
                    </strong>{' '}
                    · Đơn #{r.bookingId}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Stars rating={r.rating} />
                  <span className="text-xs text-slate-400 font-mono">{formatDateVN(r.createdAt)}</span>
                </div>
              </div>

              {r.comment ? (
                <p className="text-xs text-slate-700 leading-relaxed italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                  &quot;{r.comment}&quot;
                </p>
              ) : (
                <p className="text-xs text-slate-400 italic">Không có nhận xét.</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                <span>
                  Dịch vụ:{' '}
                  <strong className="text-slate-700">{r.services.map((s) => s.name).join(', ') || '—'}</strong>
                </span>
                <span>
                  Nhân viên:{' '}
                  <strong className="text-indigo-700">{r.staffs.map((s) => s.fullName).join(', ') || '—'}</strong>
                </span>
              </div>

              <div className="flex justify-end gap-2 text-xs">
                {confirmHideId === r.id ? (
                  <>
                    <span className="self-center text-rose-600">Ẩn đánh giá này? Khách sẽ không đánh giá lại được.</span>
                    <button
                      type="button"
                      onClick={() => setConfirmHideId(null)}
                      disabled={deleteReview.isPending}
                      className="px-3 py-1 rounded-lg border border-slate-200 text-slate-600 font-bold cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHide(r.id)}
                      disabled={deleteReview.isPending}
                      className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold cursor-pointer"
                    >
                      {deleteReview.isPending ? 'Đang ẩn...' : 'Ẩn'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmHideId(r.id)}
                    className="px-3 py-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 font-bold cursor-pointer"
                  >
                    Ẩn đánh giá
                  </button>
                )}
              </div>
            </div>
          ))}

          {reviews.length === 0 && (
            <p className="py-10 text-center text-xs text-slate-400">
              {isLoading ? 'Đang tải đánh giá…' : isError ? '—' : 'Chưa có đánh giá nào khớp bộ lọc.'}
            </p>
          )}
        </div>

        {meta && meta.total > 0 && (
          <SimplePagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            disabled={isFetching}
            onChange={setPage}
          />
        )}
      </div>
    </div>
  )
}
