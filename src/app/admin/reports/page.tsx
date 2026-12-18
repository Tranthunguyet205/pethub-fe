'use client'

import React, { useState } from 'react'
import { useRevenueReport } from '@/hooks/useReportQueries'
import { useFormatters } from '@/hooks/useFormatters'
import type { RevenueReport } from '@/types'
import { PAYMENT_METHOD_LABELS } from '@/utils/payment'

/** Năm hiện tại theo giờ Việt Nam (khớp cách backend chia năm) */
const currentYearVN = () =>
  Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(new Date()))

const describeYearChange = ({ previousYear }: RevenueReport) => {
  if (previousYear.changePercent === null) return 'Năm trước chưa có doanh thu'
  if (previousYear.changePercent === 0) return 'Bằng năm trước'
  const arrow = previousYear.changePercent > 0 ? '↑' : '↓'
  return `${arrow} ${Math.abs(previousYear.changePercent)}% so với năm trước`
}

export default function AdminReportsPage() {
  const { formatVND } = useFormatters()
  const thisYear = currentYearVN()
  const [year, setYear] = useState(thisYear)

  const { data: report, isLoading, isError, isFetching, refetch } = useRevenueReport(year)
  // Đang chuyển năm: keepPreviousData vẫn giữ số năm cũ, đừng để nó trông như số của năm mới
  const isStale = report !== undefined && report.year !== year

  const placeholder = isLoading ? '…' : '—'
  const maxMonthRevenue = Math.max(1, ...(report?.months.map((m) => m.revenue) ?? []))
  const totals = report?.totals

  const kpiCards = [
    {
      label: `Doanh thu ${year}`,
      value: totals && formatVND(totals.revenue),
      note: report && describeYearChange(report),
      className: 'text-emerald-700',
    },
    {
      label: 'Đơn hoàn thành',
      value: totals?.completedBookings,
      note: totals && `Grooming ${formatVND(totals.groomingRevenue)}`,
      className: 'text-slate-900',
    },
    {
      label: 'Giá trị TB / đơn',
      value: totals && formatVND(totals.averageOrderValue),
      note: totals && `Lưu trú ${formatVND(totals.boardingRevenue)}`,
      className: 'text-indigo-700',
    },
    {
      label: 'Chưa thu tiền',
      value: totals && formatVND(totals.unpaidRevenue),
      note: totals && `Đã thu ${formatVND(totals.paidRevenue)}`,
      className: 'text-amber-700',
    },
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900">
            Báo cáo Thống kê & Doanh thu (Reports & Analytics)
          </h1>
          <p className="text-xs text-slate-500">
            Doanh thu = đơn đã hoàn thành, trừ đơn đã hoàn tiền, tính theo tháng trả thú cưng. Gồm cả đơn chưa
            ghi nhận thanh toán.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 text-xs font-bold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setYear((y) => y - 1)}
            className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="Năm trước"
          >
            ‹
          </button>
          <span className="px-3 text-slate-900">Năm {year}</span>
          <button
            type="button"
            onClick={() => setYear((y) => y + 1)}
            disabled={year >= thisYear}
            className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            aria-label="Năm sau"
          >
            ›
          </button>
        </div>
      </div>

      {isError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
          <span>⚠️ Không tải được báo cáo năm {year}.</span>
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

      <div className={`space-y-6 transition-opacity ${isStale ? 'opacity-50' : ''}`}>
        {/* KPI */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card) => (
            <div key={card.label} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.label}</div>
              <div className={`text-lg sm:text-2xl font-extrabold font-display mt-2 ${card.className}`}>
                {card.value ?? placeholder}
              </div>
              <div className="text-xs text-slate-500 mt-1">{card.note}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Doanh thu theo tháng */}
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900 text-base font-display">Doanh thu theo tháng</h3>
              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" /> Grooming
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-teal-500" /> Lưu trú
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {report?.months.map((m) => (
                <div key={m.month} className="grid grid-cols-[4.5rem_1fr_7.5rem] items-center gap-3 text-xs">
                  <span className="font-semibold text-slate-600">Tháng {String(m.month).padStart(2, '0')}</span>
                  <div
                    className="flex h-3 bg-slate-100 rounded-full overflow-hidden"
                    title={`Grooming ${formatVND(m.groomingRevenue)} · Lưu trú ${formatVND(m.boardingRevenue)}`}
                  >
                    <div className="h-full bg-indigo-600" style={{ width: `${(m.groomingRevenue / maxMonthRevenue) * 100}%` }} />
                    <div className="h-full bg-teal-500" style={{ width: `${(m.boardingRevenue / maxMonthRevenue) * 100}%` }} />
                  </div>
                  <span className="text-right font-mono">
                    {m.revenue > 0 ? (
                      <>
                        <span className="text-emerald-700 font-bold">{formatVND(m.revenue)}</span>
                        <span className="block text-[10px] text-slate-400">{m.completedBookings} đơn</span>
                      </>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </span>
                </div>
              ))}
              {!report && <p className="py-10 text-center text-xs text-slate-400">{placeholder}</p>}
            </div>
          </div>

          {/* Phương thức thanh toán */}
          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-soft space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base font-display">Theo phương thức thanh toán</h3>
              <p className="text-[11px] text-slate-500">Chỉ tính đơn đã ghi nhận thanh toán.</p>
            </div>
            <div className="space-y-3">
              {report?.byPaymentMethod.map((entry) => {
                const percent = totals?.paidRevenue ? Math.round((entry.amount / totals.paidRevenue) * 100) : 0
                return (
                  <div key={entry.method} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{PAYMENT_METHOD_LABELS[entry.method]}</span>
                      <span className="font-mono text-slate-900">{formatVND(entry.amount)}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full" style={{ width: `${percent}%` }} />
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {entry.count} đơn · {percent}%
                    </div>
                  </div>
                )
              })}
              {totals && totals.paidRevenue === 0 && (
                <p className="text-xs text-slate-400 italic">
                  Năm {year} chưa có đơn nào được ghi nhận thanh toán. Ghi nhận ở trang Hóa đơn.
                </p>
              )}
              {!report && <p className="py-6 text-center text-xs text-slate-400">{placeholder}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
