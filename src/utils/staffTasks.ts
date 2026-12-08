import type { Booking, BookingServiceItem } from '@/types'

/** Một bước dịch vụ cần người làm, kèm đơn chứa nó */
export interface StaffTask {
  item: BookingServiceItem
  booking: Booking
}

/**
 * Trải các đơn đang chạy thành danh sách việc phân công được, sắp theo giờ hẹn.
 *
 * Bỏ hai bước hệ thống CHECK_IN / CHECK_OUT (backend tự quản, không phân công —
 * giống trang /admin/bookings) và các bước đã COMPLETED.
 */
export function buildStaffTasks(bookings: Booking[]): StaffTask[] {
  const tasks: StaffTask[] = []
  for (const booking of bookings) {
    for (const item of booking.bookingServices ?? []) {
      const category = item.service?.category
      if (category === 'CHECK_IN' || category === 'CHECK_OUT') continue
      if (item.status === 'COMPLETED') continue
      tasks.push({ item, booking })
    }
  }

  // Đơn chưa có giờ hẹn xếp cuối
  const timeOf = (t: StaffTask) => t.booking.expectedCheckInDate ?? '9999'
  return tasks.sort(
    (a, b) =>
      timeOf(a).localeCompare(timeOf(b)) ||
      a.booking.id - b.booking.id ||
      a.item.id - b.item.id,
  )
}

/** "08/12 09:00" theo giờ máy người dùng; đơn chưa có giờ hẹn trả '—' */
export function formatTaskTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  const date = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
  const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return `${date} ${time}`
}
