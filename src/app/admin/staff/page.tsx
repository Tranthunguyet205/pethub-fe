'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useStaffList } from '@/hooks/useUserQueries'
import { ACTIVE_BOOKINGS_PAGE_SIZE, useActiveBookings } from '@/hooks/useBookingQueries'
import { UserCreateModal } from '@/components/admin/UserCreateModal'
import { StaffAssignModal } from '@/components/admin/StaffAssignModal'
import { buildStaffTasks, formatTaskTime, type StaffTask } from '@/utils/staffTasks'

/**
 * Backend chưa có model ca trực (giờ làm, ngày nghỉ). "Phân ca" ở đây là giao
 * từng bước dịch vụ của các đơn đang chạy cho nhân viên — cùng API với ô chọn
 * nhân viên ở /admin/bookings.
 *
 * Giữ đồng bộ với pethub-app/app/pages/admin/staff.vue
 */

interface StaffWorkload {
  inProgress: StaffTask[]
  pending: StaffTask[]
}

const EMPTY_WORKLOAD: StaffWorkload = { inProgress: [], pending: [] }

const describeTask = ({ item, booking }: StaffTask) =>
  `${item.service?.name ?? 'Dịch vụ'} bé ${booking.pet?.name ?? '—'}`

export default function AdminStaffPage() {
  const { data: staffData, isLoading: isLoadingStaff, isError: isStaffError } = useStaffList()
  const {
    bookings,
    isLoading: isLoadingBookings,
    isError: isBookingsError,
    isTruncated,
  } = useActiveBookings()

  const staffList = useMemo(() => staffData ?? [], [staffData])
  const tasks = useMemo(() => buildStaffTasks(bookings), [bookings])

  const [search, setSearch] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  // Giữ ID thay vì object: sau khi giao việc, dữ liệu mới tự chảy vào modal
  const [assigningStaffId, setAssigningStaffId] = useState<number | null>(null)

  const [toastMessage, setToastMessage] = useState('')
  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 4000)
  }

  /** Việc đang làm / chờ làm của từng nhân viên, đã sắp theo giờ hẹn */
  const workloadByStaff = useMemo(() => {
    const map = new Map<number, StaffWorkload>()
    for (const task of tasks) {
      const id = task.item.staffId
      if (id === null || id === undefined) continue
      const workload = map.get(id) ?? { inProgress: [], pending: [] }
      if (task.item.status === 'IN_PROGRESS') workload.inProgress.push(task)
      else workload.pending.push(task)
      map.set(id, workload)
    }
    return map
  }, [tasks])

  const workloadOf = (id: string | number) => workloadByStaff.get(Number(id)) ?? EMPTY_WORKLOAD

  const unassignedCount = useMemo(
    () => tasks.filter((t) => t.item.staffId === null || t.item.staffId === undefined).length,
    [tasks],
  )

  const stats = useMemo(() => {
    let onDuty = 0
    let free = 0
    for (const st of staffList) {
      const w = workloadByStaff.get(Number(st.id))
      if (w?.inProgress.length) onDuty += 1
      else if (!w?.pending.length) free += 1
    }
    return { total: staffList.length, onDuty, free }
  }, [staffList, workloadByStaff])

  const visibleStaff = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return staffList
    return staffList.filter((st) =>
      [st.fullName, st.specialty, st.phoneNumber, st.email].some((text) =>
        text?.toLowerCase().includes(keyword),
      ),
    )
  }, [staffList, search])

  const assigningStaff = useMemo(
    () => staffList.find((st) => Number(st.id) === assigningStaffId) ?? null,
    [staffList, assigningStaffId],
  )

  const statCards = [
    { label: 'Tổng nhân sự', value: stats.total, color: 'text-slate-900' },
    { label: 'Đang có ca', value: stats.onDuty, color: 'text-amber-600' },
    { label: 'Sẵn sàng', value: stats.free, color: 'text-emerald-600' },
    { label: 'Việc chưa phân công', value: unassignedCount, color: 'text-rose-600' },
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-[100] flex items-center gap-3 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl border border-slate-700 text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200">
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage('')}
            aria-label="Đóng thông báo"
            className="ml-2 text-slate-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900">
            Quản lý Nhân sự & Phân ca (Staff Assignments)
          </h1>
          <p className="text-xs text-slate-500">
            Theo dõi khối lượng công việc và giao việc trong các đơn đang chạy cho kỹ thuật viên.
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs cursor-pointer"
        >
          + Thêm nhân sự mới
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.label}</div>
            <div className={`text-2xl font-extrabold font-display mt-1 ${card.color}`}>
              {isLoadingStaff || isLoadingBookings ? '…' : card.value}
            </div>
          </div>
        ))}
      </div>

      {isBookingsError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          ⚠️ Không tải được danh sách đơn đang chạy, nên cột trạng thái và số việc có thể chưa đúng. Hãy tải lại trang.
        </div>
      )}

      {isTruncated && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
          ⚠️ Có trạng thái đang nhiều hơn {ACTIVE_BOOKINGS_PAGE_SIZE} đơn nên trang này chỉ hiện một phần công việc.
          Xem đầy đủ ở{' '}
          <Link href="/admin/bookings" className="font-bold underline">
            Quản lý Đặt lịch
          </Link>
          .
        </div>
      )}

      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-soft space-y-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên, chuyên môn, số điện thoại hoặc email…"
          className="w-full sm:max-w-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-purple-500 text-xs"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Kỹ thuật viên</th>
                <th className="py-3 px-4">Chuyên môn</th>
                <th className="py-3 px-4">Số điện thoại</th>
                <th className="py-3 px-4">Trạng thái ca trực</th>
                <th className="py-3 px-4">Ca đang thực hiện</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoadingStaff ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Đang tải danh sách nhân sự…
                  </td>
                </tr>
              ) : isStaffError ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-rose-600">
                    Không tải được danh sách nhân sự. Hãy tải lại trang.
                  </td>
                </tr>
              ) : visibleStaff.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    {staffList.length === 0
                      ? 'Chưa có nhân sự nào. Bấm "+ Thêm nhân sự mới" để tạo tài khoản đầu tiên.'
                      : 'Không có nhân sự nào khớp từ khoá.'}
                  </td>
                </tr>
              ) : (
                visibleStaff.map((st) => {
                  const { inProgress, pending } = workloadOf(st.id)
                  const total = inProgress.length + pending.length
                  const current = inProgress[0]
                  const next = pending[0]

                  return (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          {st.avatarUrl ? (
                            <img
                              src={st.avatarUrl}
                              alt={st.fullName}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold shrink-0">
                              {(st.fullName.trim().split(/\s+/).pop() || '?').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900">{st.fullName}</div>
                            <div className="text-[11px] text-slate-400 truncate">{st.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">{st.specialty || '—'}</td>
                      <td className="py-3.5 px-4 font-mono">{st.phoneNumber || '—'}</td>
                      <td className="py-3.5 px-4">
                        {isLoadingBookings ? (
                          <span className="text-slate-400">…</span>
                        ) : current ? (
                          <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-amber-100 text-amber-800">
                            ⚡ Đang có ca
                          </span>
                        ) : next ? (
                          <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-blue-100 text-blue-800">
                            📅 Có lịch ({pending.length} việc)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-800">
                            ✓ Sẵn sàng
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700">
                        {isLoadingBookings ? (
                          <span className="text-slate-400">…</span>
                        ) : current ? (
                          <>
                            {describeTask(current)}
                            {current.item.actualStartTime && (
                              <span className="text-slate-400"> (từ {formatTaskTime(current.item.actualStartTime)})</span>
                            )}
                            {total > 1 && <div className="text-[11px] text-slate-400">+{total - 1} việc khác</div>}
                          </>
                        ) : next ? (
                          <>
                            <span className="text-slate-400">Sắp tới: </span>
                            {describeTask(next)}
                            <span className="text-slate-400"> · {formatTaskTime(next.booking.expectedCheckInDate)}</span>
                            {total > 1 && <div className="text-[11px] text-slate-400">+{total - 1} việc khác</div>}
                          </>
                        ) : (
                          <span className="text-slate-400">Chưa có ca</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setAssigningStaffId(Number(st.id))}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer whitespace-nowrap"
                        >
                          Phân ca →
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <UserCreateModal
        isOpen={isCreateOpen}
        fixedRole="STAFF"
        onClose={() => setIsCreateOpen(false)}
        onSuccess={(newUser) => showToast(`Đã thêm nhân sự ${newUser.fullName}.`)}
      />

      {assigningStaff && (
        <StaffAssignModal
          key={assigningStaff.id}
          staff={assigningStaff}
          tasks={tasks}
          onClose={() => setAssigningStaffId(null)}
        />
      )}
    </div>
  )
}
