'use client'

import React from 'react'
import Link from 'next/link'
import { useDashboardStats } from '@/hooks/useDashboardQueries'
import { useFormatters } from '@/hooks/useFormatters'
import type { DashboardStats } from '@/types'

const describeBookingTrend = ({ changePercent }: DashboardStats['bookings']) => {
  if (changePercent === null) return 'Cùng ngày tuần trước không có đơn'
  if (changePercent === 0) return 'Bằng cùng ngày tuần trước'
  return `${changePercent > 0 ? '↑' : '↓'} ${Math.abs(changePercent)}% so với cùng ngày tuần trước`
}

const describeRooms = ({ total, occupied, maintenance }: DashboardStats['rooms']) =>
  `${occupied}/${total} phòng đang có thú` + (maintenance > 0 ? ` · ${maintenance} bảo trì` : '')

/** Chưa có đánh giá thì ghi rõ, không hiện "0" (dễ hiểu nhầm là bị chấm 0 sao) */
const formatRating = ({ averageRating }: DashboardStats['reviews']) =>
  averageRating === null ? 'Chưa có' : `★ ${averageRating.toFixed(1)}`

const describeReviews = ({ totalReviews, thisMonth }: DashboardStats['reviews']) => {
  if (totalReviews === 0) return 'Chưa có khách nào đánh giá'
  const month =
    thisMonth.totalReviews > 0
      ? `Tháng này ★ ${thisMonth.averageRating!.toFixed(1)} (${thisMonth.totalReviews})`
      : 'Tháng này chưa có đánh giá'
  return `${totalReviews} đánh giá · ${month}`
}

export default function AdminDashboardPage() {
  const { data: stats, isLoading, isError, isFetching, refetch } = useDashboardStats()
  const { formatVND } = useFormatters()

  // Chưa có số thì hiện "…" khi đang tải, "—" khi lỗi; không hiện 0 để khỏi nhầm là số thật
  const placeholder = isLoading ? '…' : '—'

  const kpiCards = [
    {
      label: 'Bookings hôm nay',
      value: stats?.bookings.today,
      note: stats && describeBookingTrend(stats.bookings),
      valueClass: 'text-3xl text-slate-900',
      noteClass: 'text-indigo-600',
    },
    {
      label: 'Doanh thu hôm nay',
      value: stats && formatVND(stats.revenue.today),
      note: stats && `Tháng này: ${formatVND(stats.revenue.thisMonth)}`,
      valueClass: 'text-lg sm:text-2xl text-emerald-700',
      noteClass: 'text-emerald-600',
    },
    {
      label: 'Công suất phòng (Occupancy)',
      value: stats && `${stats.rooms.occupancyRate}%`,
      note: stats && describeRooms(stats.rooms),
      valueClass: 'text-3xl text-indigo-700',
      noteClass: 'text-slate-500',
    },
    {
      label: 'Dịch vụ hoàn thành hôm nay',
      value: stats?.services.completedToday,
      note: stats && `${stats.services.activeBookings} đơn đang chăm sóc`,
      valueClass: 'text-3xl text-teal-700',
      noteClass: 'text-teal-600',
    },
    {
      label: 'Đánh giá trung bình',
      value: stats && formatRating(stats.reviews),
      note: stats && describeReviews(stats.reviews),
      valueClass: 'text-3xl text-amber-500',
      noteClass: 'text-slate-500',
      href: '/admin/reviews',
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight">
          Bảng Quản trị & Chỉ số Vận hành (Admin Dashboard)
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Tổng quan công suất cơ sở, doanh thu và phân bổ nhân sự.
        </p>
      </div>

      {isError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
          <span>
            {stats
              ? '⚠️ Không cập nhật được số liệu mới. Trang đang hiện số liệu của lần tải trước.'
              : '⚠️ Không tải được số liệu tổng quan.'}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="font-bold underline cursor-pointer disabled:opacity-50"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* KPI — 5 thẻ: 2 cột trên mobile, 3 cột tablet, 1 hàng từ xl (lg chưa đủ chỗ cho số tiền) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpiCards.map((card) => {
          const body = (
            <>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {card.label}
              </div>
              <div className={`font-extrabold font-display mt-2 ${card.valueClass}`}>
                {card.value ?? placeholder}
              </div>
              <div className={`text-xs font-medium mt-1 ${card.noteClass}`}>{card.note}</div>
            </>
          )
          const cardClass = 'block bg-white p-5 rounded-2xl border border-slate-200 shadow-xs'
          return card.href ? (
            <Link
              key={card.label}
              href={card.href}
              className={`${cardClass} hover:border-amber-300 hover:shadow-soft transition-all`}
            >
              {body}
            </Link>
          ) : (
            <div key={card.label} className={cardClass}>
              {body}
            </div>
          )
        })}
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Popular Services */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-soft space-y-4">
          <h3 className="font-bold text-slate-900 text-base font-display">
            Dịch vụ Phổ biến nhất tháng này
          </h3>
          <div className="space-y-3">
            {stats?.popularServices.map((srv) => (
              <div key={srv.serviceId} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs font-medium">
                  <span className="text-slate-800">{srv.name}</span>
                  <span className="text-slate-500 font-bold whitespace-nowrap">
                    {srv.count} lượt ({srv.percent}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${srv.percent}%` }}
                  />
                </div>
              </div>
            ))}
            {!stats?.popularServices.length && (
              <p className="py-6 text-center text-xs text-slate-400">
                {stats ? 'Tháng này chưa có lượt đặt dịch vụ nào.' : placeholder}
              </p>
            )}
          </div>
        </div>

        {/* Staff Performance */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-soft space-y-4">
          <h3 className="font-bold text-slate-900 text-base font-display">
            Hiệu suất Nhân viên tháng này (Staff Performance)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Nhân viên</th>
                  <th className="py-2.5 px-3">Đã xong</th>
                  <th className="py-2.5 px-3" title="Đánh giá khách gửi trong tháng cho các đơn nhân viên có làm">
                    Đánh giá
                  </th>
                  <th className="py-2.5 px-3 text-right">Doanh thu dịch vụ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats?.staffPerformance.map((staff) => (
                  <tr key={staff.staffId} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-medium text-slate-900">{staff.fullName}</td>
                    <td className="py-3 px-3">{staff.completedServices} dịch vụ</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {staff.averageRating === null ? (
                        <span className="text-slate-300">—</span>
                      ) : (
                        <>
                          <span className="font-bold text-amber-600">★ {staff.averageRating.toFixed(1)}</span>
                          <span className="text-slate-400"> ({staff.reviewCount})</span>
                        </>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-medium text-slate-900">
                      {formatVND(staff.revenue)}
                    </td>
                  </tr>
                ))}
                {!stats?.staffPerformance.length && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      {stats
                        ? 'Tháng này chưa có dịch vụ nào được nhân viên hoàn thành.'
                        : placeholder}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
