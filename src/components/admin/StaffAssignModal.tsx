'use client'

import React, { useMemo, useState } from 'react'
import type { Booking, User } from '@/types'
import { useAssignStaff } from '@/hooks/useBookingQueries'
import { useFormatters } from '@/hooks/useFormatters'
import { formatTaskTime, type StaffTask } from '@/utils/staffTasks'

interface StaffAssignModalProps {
  staff: User
  /** Mọi việc còn phải làm trong các đơn đang chạy (của tất cả nhân viên) */
  tasks: StaffTask[]
  onClose: () => void
}

type TabKey = 'unassigned' | 'mine' | 'others'

const itemStatusBadge: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'Chờ làm', className: 'bg-slate-100 text-slate-600' },
  IN_PROGRESS: { label: 'Đang làm', className: 'bg-teal-100 text-teal-700' },
}

/**
 * Phân ca = giao từng bước dịch vụ của các đơn đang chạy cho một nhân viên
 * (PATCH /booking-services/:id với staffId).
 *
 * Trùng lịch do backend kiểm tra: nhân viên đã có việc ở một đơn KHÁC chồng giờ
 * thì backend trả 400, modal chỉ hiện lại đúng thông báo đó.
 *
 * Trang cha phải render kèm `key={staff.id}` để state được làm mới khi đổi nhân viên.
 */
export function StaffAssignModal({ staff, tasks, onClose }: StaffAssignModalProps) {
  const { getStatusBadge } = useFormatters()
  const { mutateAsync: assignStaff } = useAssignStaff()

  const staffId = Number(staff.id)
  const shortName = staff.fullName.trim().split(/\s+/).pop() || staff.fullName

  const [tab, setTab] = useState<TabKey>('unassigned')
  const [search, setSearch] = useState('')
  const [pendingItemId, setPendingItemId] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  const buckets = useMemo(() => {
    const result: Record<TabKey, StaffTask[]> = { unassigned: [], mine: [], others: [] }
    for (const task of tasks) {
      if (task.item.staffId === null || task.item.staffId === undefined) result.unassigned.push(task)
      else if (task.item.staffId === staffId) result.mine.push(task)
      else result.others.push(task)
    }
    return result
  }, [tasks, staffId])

  /** Lọc theo từ khoá rồi gom theo đơn, giữ nguyên thứ tự giờ hẹn của `tasks` */
  const groups = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    const visible = buckets[tab].filter(({ item, booking }) => {
      if (!keyword) return true
      return [
        item.service?.name,
        booking.pet?.name,
        booking.user?.fullName,
        item.staff?.fullName,
        `#${booking.id}`,
      ].some((text) => text?.toLowerCase().includes(keyword))
    })

    const byBooking = new Map<number, { booking: Booking; tasks: StaffTask[] }>()
    for (const task of visible) {
      const group = byBooking.get(task.booking.id)
      if (group) group.tasks.push(task)
      else byBooking.set(task.booking.id, { booking: task.booking, tasks: [task] })
    }
    return [...byBooking.values()]
  }, [buckets, tab, search])

  const handleAssign = async (task: StaffTask) => {
    setPendingItemId(task.item.id)
    setFeedback(null)
    try {
      await assignStaff({ serviceItemId: task.item.id, staffId })
      setFeedback({
        type: 'ok',
        text: `Đã giao "${task.item.service.name}" (đơn #${task.booking.id}) cho ${staff.fullName}.`,
      })
    } catch (err: unknown) {
      // pethubFetch gắn body lỗi của backend vào error.data; NestJS có thể trả message dạng mảng
      const e = err as { data?: { message?: string | string[] }; message?: string }
      const raw = e?.data?.message || e?.message
      setFeedback({
        type: 'error',
        text: (Array.isArray(raw) ? raw.join(' ') : raw) || 'Không thể phân công. Vui lòng thử lại.',
      })
    } finally {
      setPendingItemId(null)
    }
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'unassigned', label: 'Chưa có người làm' },
    { key: 'mine', label: `Việc của ${shortName}` },
    { key: 'others', label: 'Người khác đang giữ' },
  ]

  const emptyText: Record<TabKey, string> = {
    unassigned: 'Không còn việc nào chưa có người phụ trách.',
    mine: `${staff.fullName} chưa được giao việc nào trong các đơn đang chạy.`,
    others: 'Chưa có việc nào được giao cho nhân viên khác.',
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="p-6 bg-linear-to-r from-purple-50 via-indigo-50/50 to-white border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {staff.avatarUrl ? (
              <img
                src={staff.avatarUrl}
                alt={staff.fullName}
                className="w-10 h-10 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center text-sm font-bold shadow-sm shrink-0">
                {shortName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-lg font-bold font-display text-slate-900 truncate">
                Phân ca cho {staff.fullName}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {staff.specialty || 'Nhân viên kỹ thuật'} · Giao từng bước dịch vụ trong các đơn đang chạy
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold transition-colors cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition-colors cursor-pointer ${
                  tab === t.key
                    ? 'bg-purple-600 border-purple-600 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t.label}
                <span
                  className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] ${
                    tab === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {buckets[t.key].length}
                </span>
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo dịch vụ, thú cưng, khách hàng hoặc mã đơn…"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-purple-500 text-xs"
          />

          {feedback && (
            <div
              role="status"
              className={`p-3 rounded-xl border flex items-start gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <span>{feedback.type === 'ok' ? '✓' : '⚠️'}</span>
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Danh sách việc, gom theo đơn */}
          <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
            {groups.length === 0 ? (
              <div className="py-10 text-center text-slate-400">
                {search.trim() ? 'Không có việc nào khớp từ khoá.' : emptyText[tab]}
              </div>
            ) : (
              groups.map(({ booking, tasks: groupTasks }) => {
                const badge = getStatusBadge(booking.status)
                return (
                  <div key={booking.id} className="rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900">
                          Đơn #{booking.id} · {booking.pet?.name ?? 'Thú cưng'}
                          <span className="ml-1.5 font-semibold text-slate-400">
                            {booking.bookingType === 'BOARDING' ? 'Lưu trú' : 'Grooming'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {booking.user?.fullName ?? '—'} · Hẹn {formatTaskTime(booking.expectedCheckInDate)}
                          {booking.bookingType === 'BOARDING' && booking.expectedCheckOutDate
                            ? ` → ${formatTaskTime(booking.expectedCheckOutDate)}`
                            : ''}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}>
                        {badge.label}
                      </span>
                    </div>

                    <ul className="divide-y divide-slate-100">
                      {groupTasks.map((task) => {
                        const { item } = task
                        const status = itemStatusBadge[item.status] ?? itemStatusBadge.PENDING
                        const isMine = item.staffId === staffId
                        const isBusy = pendingItemId === item.id
                        return (
                          <li key={item.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 truncate">{item.service?.name}</div>
                              <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${status.className}`}>
                                  {status.label}
                                </span>
                                {item.service?.durationMinutes ? <span>{item.service.durationMinutes} phút</span> : null}
                                {item.staff && !isMine ? <span>Đang giao: {item.staff.fullName}</span> : null}
                              </div>
                            </div>

                            {isMine ? (
                              <span className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                                ✓ Đang phụ trách
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAssign(task)}
                                disabled={pendingItemId !== null}
                                className="shrink-0 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                {isBusy
                                  ? 'Đang giao…'
                                  : item.staffId
                                    ? `Chuyển cho ${shortName}`
                                    : 'Giao việc'}
                              </button>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })
            )}
          </div>

          <p className="text-[11px] text-slate-400">
            Hệ thống tự chặn nếu nhân viên đã có việc ở một đơn khác trùng giờ. Bước Check-in / Check-out không cần
            phân công.
          </p>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
