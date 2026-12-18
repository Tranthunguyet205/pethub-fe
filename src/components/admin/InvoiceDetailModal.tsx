'use client'

import React, { useState } from 'react'
import { useInvoice, useUpdatePayment } from '@/hooks/useInvoiceQueries'
import { useFormatters } from '@/hooks/useFormatters'
import type { PaymentMethod } from '@/types'
import { getApiErrorMessage, getApiErrorStatus } from '@/utils/api'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_BADGES,
  formatDateTimeVN,
  printInvoice,
} from '@/utils/payment'

interface InvoiceDetailModalProps {
  /** null = đóng */
  bookingId: number | null
  onClose: () => void
  onSuccess: (message: string) => void
}

const METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]

export function InvoiceDetailModal({ bookingId, onClose, onSuccess }: InvoiceDetailModalProps) {
  if (bookingId === null) return null
  // key: đổi hóa đơn thì form bên trong (phương thức, ghi chú) reset về mặc định
  return (
    <InvoiceDetailContent key={bookingId} bookingId={bookingId} onClose={onClose} onSuccess={onSuccess} />
  )
}

function InvoiceDetailContent({
  bookingId,
  onClose,
  onSuccess,
}: InvoiceDetailModalProps & { bookingId: number }) {
  const { formatVND } = useFormatters()
  const { data: invoice, isLoading, isError, refetch } = useInvoice(bookingId)
  const updatePayment = useUpdatePayment()

  const [method, setMethod] = useState<PaymentMethod>('CASH')
  const [note, setNote] = useState('')
  const [confirmRefund, setConfirmRefund] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const submit = async (action: 'PAID' | 'REFUNDED') => {
    setErrorMessage('')
    const paymentNote = note.trim() || undefined
    try {
      await updatePayment.mutateAsync({
        bookingId,
        dto:
          action === 'PAID'
            ? { paymentStatus: 'PAID', paymentMethod: method, paymentNote }
            : { paymentStatus: 'REFUNDED', paymentNote },
      })
      setNote('')
      setConfirmRefund(false)
      onSuccess(
        action === 'PAID'
          ? `Đã ghi nhận thanh toán cho ${invoice?.invoiceNumber}`
          : `Đã hoàn tiền ${invoice?.invoiceNumber}`,
      )
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, 'Không cập nhật được thanh toán'))
      // 409: người khác vừa cập nhật → tải lại để thấy trạng thái mới
      if (getApiErrorStatus(err) === 409) refetch()
    }
  }

  const handlePrint = () => {
    if (invoice && !printInvoice(invoice, formatVND)) {
      setErrorMessage('Trình duyệt đã chặn cửa sổ in. Hãy cho phép pop-up cho trang này.')
    }
  }

  const isPending = updatePayment.isPending

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-base font-display">
              {invoice?.invoiceNumber ?? `Hóa đơn đơn #${bookingId}`}
            </h3>
            {invoice && (
              <p className="text-[11px] text-slate-500">
                Xuất lúc {formatDateTimeVN(invoice.issuedAt)} · Đơn #{invoice.bookingId} ·{' '}
                {invoice.bookingType === 'BOARDING' ? 'Lưu trú' : 'Grooming'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {isLoading && <p className="py-10 text-center text-xs text-slate-400">Đang tải hóa đơn…</p>}

          {isError && !invoice && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
              <span>⚠️ Không tải được hóa đơn.</span>
              <button type="button" onClick={() => refetch()} className="font-bold underline cursor-pointer">
                Thử lại
              </button>
            </div>
          )}

          {invoice && (
            <>
              {/* Khách & thú cưng */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Khách hàng</div>
                  <div className="font-bold text-slate-900 mt-1">{invoice.customer.fullName}</div>
                  <div className="text-slate-500">{invoice.customer.phoneNumber ?? '—'}</div>
                  <div className="text-slate-500 truncate">{invoice.customer.email}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-400 font-semibold uppercase text-[10px]">Thú cưng</div>
                  <div className="font-bold text-slate-900 mt-1">{invoice.pet.name}</div>
                  <div className="text-slate-500">
                    {[invoice.pet.species, invoice.pet.breed].filter(Boolean).join(' · ')}
                  </div>
                </div>
              </div>

              {/* Dòng tiền */}
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Nội dung</th>
                    <th className="py-2 px-3 text-right">SL</th>
                    <th className="py-2 px-3 text-right">Đơn giá</th>
                    <th className="py-2 px-3 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800">{item.name}</div>
                        {item.staffName && (
                          <div className="text-[10px] text-slate-400">NV: {item.staffName}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {item.quantity}
                        {item.type === 'ROOM' && ' đêm'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatVND(item.unitPrice)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        {formatVND(item.amount)}
                      </td>
                    </tr>
                  ))}
                  {invoice.items.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-400">
                        Đơn không có dòng tính tiền.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="pt-3 px-3 text-right font-bold text-slate-900">
                      Tổng cộng
                    </td>
                    <td className="pt-3 px-3 text-right font-mono font-extrabold text-base text-slate-900">
                      {formatVND(invoice.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>

              {/* Thanh toán */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">Thanh toán</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${PAYMENT_STATUS_BADGES[invoice.paymentStatus].className}`}
                  >
                    {PAYMENT_STATUS_BADGES[invoice.paymentStatus].label}
                  </span>
                </div>

                {invoice.paymentStatus !== 'UNPAID' && (
                  <div className="text-slate-600 space-y-0.5">
                    <div>
                      Phương thức:{' '}
                      <strong>
                        {invoice.paymentMethod ? PAYMENT_METHOD_LABELS[invoice.paymentMethod] : '—'}
                      </strong>
                    </div>
                    <div>Thu lúc: {formatDateTimeVN(invoice.paidAt)}</div>
                    {invoice.paymentNote && <div>Ghi chú: {invoice.paymentNote}</div>}
                  </div>
                )}

                {invoice.paymentStatus === 'UNPAID' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {METHODS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMethod(m)}
                          className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer transition-colors ${
                            method === m
                              ? 'bg-purple-600 border-purple-600 text-white'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {PAYMENT_METHOD_LABELS[m]}
                        </button>
                      ))}
                    </div>
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={500}
                      placeholder="Ghi chú (mã giao dịch chuyển khoản...)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                )}

                {invoice.paymentStatus === 'PAID' && confirmRefund && (
                  <div className="space-y-2 p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <p className="text-rose-700">
                      Hoàn tiền {formatVND(invoice.totalAmount)} cho khách? Đơn sẽ không còn được tính vào
                      doanh thu, và không hoàn tác được.
                    </p>
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={500}
                      placeholder="Lý do hoàn tiền"
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {errorMessage && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Hành động */}
        {invoice && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 p-5 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePrint}
              className="mr-auto px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
            >
              🖨️ In hóa đơn
            </button>

            {invoice.paymentStatus === 'UNPAID' && (
              <button
                type="button"
                onClick={() => submit('PAID')}
                disabled={isPending}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-soft cursor-pointer"
              >
                {isPending ? 'Đang lưu...' : `Xác nhận đã thu ${formatVND(invoice.totalAmount)}`}
              </button>
            )}

            {invoice.paymentStatus === 'PAID' &&
              (confirmRefund ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmRefund(false)
                      setNote('')
                    }}
                    disabled={isPending}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    onClick={() => submit('REFUNDED')}
                    disabled={isPending}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold shadow-soft cursor-pointer"
                  >
                    {isPending ? 'Đang xử lý...' : 'Xác nhận hoàn tiền'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRefund(true)}
                  className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                >
                  Hoàn tiền
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}
