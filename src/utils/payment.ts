import type { Invoice, PaymentMethod, PaymentStatus } from '@/types'

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản',
  ONLINE: 'Thanh toán online',
}

export const PAYMENT_STATUS_BADGES: Record<PaymentStatus, { label: string; className: string }> = {
  UNPAID: { label: 'Chờ thanh toán', className: 'bg-amber-100 text-amber-800' },
  PAID: { label: '✓ Đã thanh toán', className: 'bg-emerald-100 text-emerald-800' },
  REFUNDED: { label: '↺ Đã hoàn tiền', className: 'bg-slate-200 text-slate-700' },
}

/** '29/11/2026 23:28' theo giờ Việt Nam, bất kể máy người dùng ở múi giờ nào */
export function formatDateTimeVN(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/** '29/11/2026' theo giờ Việt Nam */
export function formatDateVN(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso))
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

/**
 * Mở cửa sổ mới chỉ chứa hóa đơn rồi gọi hộp thoại in của trình duyệt.
 * Không in thẳng trang admin vì sidebar, header và modal sẽ lẫn vào bản in.
 * Trả về false nếu trình duyệt chặn pop-up.
 */
export function printInvoice(invoice: Invoice, formatVND: (amount: number) => string): boolean {
  const win = window.open('', '_blank', 'width=800,height=900')
  if (!win) return false

  const rows = invoice.items
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(item.name)}${item.staffName ? `<div class="muted">NV: ${escapeHtml(item.staffName)}</div>` : ''}</td>
          <td class="num">${item.quantity}${item.type === 'ROOM' ? ' đêm' : ''}</td>
          <td class="num">${formatVND(item.unitPrice)}</td>
          <td class="num">${formatVND(item.amount)}</td>
        </tr>`,
    )
    .join('')

  const status = PAYMENT_STATUS_BADGES[invoice.paymentStatus].label
  const method = invoice.paymentMethod ? PAYMENT_METHOD_LABELS[invoice.paymentMethod] : '—'

  win.document.write(`<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8" />
<title>${escapeHtml(invoice.invoiceNumber)}</title>
<style>
  body { font-family: system-ui, sans-serif; color: #0f172a; padding: 32px; font-size: 13px; }
  h1 { margin: 0; font-size: 22px; }
  .muted { color: #64748b; font-size: 11px; }
  .row { display: flex; justify-content: space-between; margin: 20px 0; gap: 24px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
  th { background: #f8fafc; font-size: 11px; text-transform: uppercase; color: #64748b; }
  .num { text-align: right; white-space: nowrap; }
  .total td { font-weight: 700; font-size: 15px; border-bottom: none; }
</style></head>
<body>
  <div class="row">
    <div><h1>PetHub</h1><div class="muted">Hóa đơn dịch vụ chăm sóc thú cưng</div></div>
    <div style="text-align:right">
      <strong>${escapeHtml(invoice.invoiceNumber)}</strong>
      <div class="muted">Ngày: ${formatDateTimeVN(invoice.issuedAt)}</div>
    </div>
  </div>
  <div class="row">
    <div>
      <div class="muted">Khách hàng</div>
      <strong>${escapeHtml(invoice.customer.fullName)}</strong>
      <div>${escapeHtml(invoice.customer.phoneNumber ?? '')}</div>
      <div>${escapeHtml(invoice.customer.email)}</div>
    </div>
    <div style="text-align:right">
      <div class="muted">Thú cưng</div>
      <strong>${escapeHtml(invoice.pet.name)}</strong>
      <div>${escapeHtml([invoice.pet.species, invoice.pet.breed].filter(Boolean).join(' · '))}</div>
    </div>
  </div>
  <table>
    <thead><tr><th>Nội dung</th><th class="num">SL</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th></tr></thead>
    <tbody>
      ${rows}
      <tr class="total"><td colspan="3" class="num">Tổng cộng</td><td class="num">${formatVND(invoice.totalAmount)}</td></tr>
    </tbody>
  </table>
  <div class="row">
    <div>Trạng thái: <strong>${escapeHtml(status)}</strong></div>
    <div>Phương thức: <strong>${escapeHtml(method)}</strong>${invoice.paidAt ? ` · ${formatDateTimeVN(invoice.paidAt)}` : ''}</div>
  </div>
</body></html>`)
  win.document.close()
  win.focus()
  win.print()
  return true
}
