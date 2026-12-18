'use client'

import React, { useState } from 'react'
import { useInvoices } from '@/hooks/useInvoiceQueries'
import { useFormatters } from '@/hooks/useFormatters'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { InvoiceDetailModal } from '@/components/admin/InvoiceDetailModal'
import { SimplePagination } from '@/components/common/SimplePagination'
import type { BookingType, PaymentStatus } from '@/types'
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_BADGES, formatDateVN } from '@/utils/payment'

const PAGE_SIZE = 10

const STATUS_TABS: { value: PaymentStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'UNPAID', label: 'Chờ thanh toán' },
  { value: 'PAID', label: 'Đã thanh toán' },
  { value: 'REFUNDED', label: 'Đã hoàn tiền' },
]

export default function AdminInvoicesPage() {
  const { formatVND } = useFormatters()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'ALL'>('ALL')
  const [typeFilter, setTypeFilter] = useState<BookingType | 'ALL'>('ALL')
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null)
  const [toastMessage, setToastMessage] = useState('')

  const debouncedSearch = useDebouncedValue(search.trim())

  const { data, isLoading, isError, isFetching, refetch } = useInvoices({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    paymentStatus: statusFilter === 'ALL' ? undefined : statusFilter,
    bookingType: typeFilter === 'ALL' ? undefined : typeFilter,
  })

  const invoices = data?.data ?? []
  const summary = data?.summary
  const meta = data?.meta

  // Thu tiền ở tab "Chờ thanh toán" làm hóa đơn rời khỏi danh sách: trang cuối có thể trống.
  // Chỉnh state ngay trong render (không dùng effect) để không vẽ một khung trống trước.
  if (meta && meta.totalPages > 0 && page > meta.totalPages) setPage(meta.totalPages)

  const showToast = (message: string) => {
    setToastMessage(message)
    setTimeout(() => setToastMessage(''), 4000)
  }

  const placeholder = isLoading ? '…' : '—'
  const summaryCards = [
    {
      label: 'Đã thu',
      entry: summary?.paid,
      className: 'text-emerald-700',
    },
    {
      label: 'Chờ thanh toán',
      entry: summary?.unpaid,
      className: 'text-amber-700',
    },
    {
      label: 'Đã hoàn tiền',
      entry: summary?.refunded,
      className: 'text-slate-600',
    },
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMessage && (
        <div className="fixed top-5 right-5 z-[60] flex items-center gap-3 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl border border-slate-700 text-xs font-semibold">
          <span>✅</span>
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage('')} className="ml-2 text-slate-400 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
      )}

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900">
          Quản lý Hóa đơn & Thanh toán (Invoices & Payments)
        </h1>
        <p className="text-xs text-slate-500">
          Mỗi đơn đã hoàn thành (check-out) là một hóa đơn. Ghi nhận thanh toán tiền mặt, chuyển khoản hoặc
          online, và hoàn tiền.
        </p>
      </div>

      {isError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
          <span>
            {data
              ? '⚠️ Không cập nhật được danh sách mới. Đang hiện dữ liệu của lần tải trước.'
              : '⚠️ Không tải được danh sách hóa đơn.'}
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

      {/* Tổng hợp — theo bộ lọc tìm kiếm / loại đơn, không phụ thuộc tab trạng thái */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.label}</div>
            <div className={`text-2xl font-extrabold font-display mt-2 ${card.className}`}>
              {card.entry ? formatVND(card.entry.amount) : placeholder}
            </div>
            <div className="text-xs text-slate-500 mt-1">{card.entry ? `${card.entry.count} hóa đơn` : ''}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-soft space-y-4">
        {/* Bộ lọc */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Tìm mã HĐ, khách, SĐT, thú cưng..."
              className="w-full sm:w-72 px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-purple-500"
            />
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as BookingType | 'ALL')
                setPage(1)
              }}
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white cursor-pointer"
            >
              <option value="ALL">Mọi loại đơn</option>
              <option value="GROOMING">Grooming</option>
              <option value="BOARDING">Lưu trú</option>
            </select>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs overflow-x-auto">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value)
                  setPage(1)
                }}
                className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-all ${
                  statusFilter === tab.value ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className={`overflow-x-auto transition-opacity ${isFetching && !isLoading ? 'opacity-60' : ''}`}>
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Số hóa đơn</th>
                <th className="py-3 px-4">Ngày</th>
                <th className="py-3 px-4">Khách hàng</th>
                <th className="py-3 px-4">Thú cưng</th>
                <th className="py-3 px-4 text-right">Tổng tiền</th>
                <th className="py-3 px-4">Phương thức</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => {
                const badge = PAYMENT_STATUS_BADGES[inv.paymentStatus]
                return (
                  <tr key={inv.bookingId} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{formatDateVN(inv.issuedAt)}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{inv.customer.fullName}</div>
                      <div className="text-[10px] text-slate-400">{inv.customer.phoneNumber}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {inv.pet.name}
                      <div className="text-[10px] text-slate-400">
                        {inv.bookingType === 'BOARDING' ? 'Lưu trú' : 'Grooming'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                      {formatVND(inv.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      {inv.paymentMethod ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold whitespace-nowrap">
                          {PAYMENT_METHOD_LABELS[inv.paymentMethod]}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] whitespace-nowrap ${badge.className}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBookingId(inv.bookingId)}
                        className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold whitespace-nowrap cursor-pointer"
                      >
                        {inv.paymentStatus === 'UNPAID' ? 'Thu tiền' : 'Chi tiết'}
                      </button>
                    </td>
                  </tr>
                )
              })}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    {isLoading
                      ? 'Đang tải hóa đơn…'
                      : isError
                        ? '—'
                        : 'Không có hóa đơn nào khớp bộ lọc.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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

      <InvoiceDetailModal
        bookingId={selectedBookingId}
        onClose={() => setSelectedBookingId(null)}
        onSuccess={showToast}
      />
    </div>
  )
}
