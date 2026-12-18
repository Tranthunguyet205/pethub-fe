import React from 'react'
import type { PaymentStatus } from '@/types'
import { PAYMENT_STATUS_BADGES } from '@/utils/payment'

/**
 * Badge trạng thái thanh toán. Chỉ nên hiện cho đơn COMPLETED: cửa hàng chỉ thu tiền
 * sau khi trả bé, nên đơn chưa xong luôn là UNPAID và badge không mang thông tin gì.
 */
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const badge = PAYMENT_STATUS_BADGES[status]
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-full font-bold text-[10px] whitespace-nowrap ${badge.className}`}
    >
      {badge.label}
    </span>
  )
}
