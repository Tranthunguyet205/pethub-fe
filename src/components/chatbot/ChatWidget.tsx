'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useChatbot } from '@/hooks/useChatbot'
import type { User, UserRole } from '@/types'
import ChatMessageBubble from './ChatMessageBubble'

const ownerSuggestions = [
  'Bảng giá dịch vụ Spa hiện tại thế nào?',
  'Ngày mai còn phòng lưu trú nào trống không?',
  'Lịch hẹn sắp tới của bé nhà mình?',
]

// STAFF và ADMIN tra cứu được dữ liệu của mọi khách hàng
const staffSuggestions = [
  'Hôm nay có những lịch hẹn nào?',
  'Ngày mai còn phòng lưu trú nào trống không?',
  'Bảng giá dịch vụ hiện tại thế nào?',
]

/** Nút chat nổi ở góc phải, đặt ở root layout để hội thoại không mất khi chuyển trang */
export default function ChatWidget() {
  const { user, role, isAuthenticated } = useAuth()

  // API bắt buộc JWT nên khách chưa đăng nhập không thấy nút này
  if (!isAuthenticated || !user) return null

  // key: đổi tài khoản thì tạo lại toàn bộ state
  return <ChatPanel key={user.id} userId={user.id} role={role} />
}

function ChatPanel({ userId, role }: { userId: User['id']; role: UserRole | null }) {
  const [isOpen, setIsOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const { messages, pendingMessage, isSending, errorMessage, send, retry, reset } = useChatbot(userId)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen) bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [isOpen, messages, pendingMessage, errorMessage])

  const submit = () => {
    if (!draft.trim() || isSending) return
    send(draft)
    setDraft('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // isComposing: bộ gõ tiếng Việt đang ghép dấu, Enter lúc này là chốt chữ chứ không phải gửi
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Mở trợ lý AI"
        title="Trợ lý PetHub AI"
        className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xl shadow-xl transition-colors cursor-pointer"
      >
        <i className="fa-solid fa-comment-dots" />
      </button>
    )
  }

  const isEmpty = messages.length === 0 && !pendingMessage
  const suggestions = role === 'OWNER' ? ownerSuggestions : staffSuggestions

  return (
    <section
      role="dialog"
      aria-label="Trợ lý PetHub AI"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setIsOpen(false)
      }}
      className="fixed z-40 inset-x-3 bottom-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-96 h-[min(36rem,calc(100dvh-1.5rem))] flex flex-col bg-slate-50 rounded-3xl border border-slate-200 shadow-2xl overflow-hidden"
    >
      <header className="flex items-center gap-3 px-4 py-3 bg-brand-600 text-white">
        <i className="fa-solid fa-paw" />
        <div className="flex-1 min-w-0">
          <p className="font-display font-bold text-sm">Trợ lý PetHub AI</p>
          <p className="text-[11px] text-brand-100">Tư vấn chăm sóc, dịch vụ & lịch hẹn</p>
        </div>
        <button
          type="button"
          onClick={reset}
          disabled={isSending || isEmpty}
          aria-label="Cuộc trò chuyện mới"
          title="Cuộc trò chuyện mới"
          className="p-2 rounded-lg hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <i className="fa-solid fa-rotate-right" />
        </button>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Đóng"
          title="Đóng"
          className="p-2 rounded-lg hover:bg-brand-700 transition-colors cursor-pointer"
        >
          <i className="fa-solid fa-xmark" />
        </button>
      </header>

      <div role="log" aria-live="polite" className="flex-1 overflow-y-auto p-4 space-y-3">
        {isEmpty && (
          <div className="space-y-3">
            <ChatMessageBubble
              role="model"
              content="Xin chào! Mình là trợ lý PetHub AI 🐾 Bạn cần hỗ trợ gì hôm nay?"
            />
            {suggestions.map((text) => (
              <button
                key={text}
                type="button"
                onClick={() => send(text)}
                className="block w-fit text-left text-xs font-semibold px-3 py-2 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 hover:bg-brand-100 transition-colors cursor-pointer"
              >
                {text}
              </button>
            ))}
          </div>
        )}

        {/* Danh sách chỉ thêm vào cuối hoặc xóa hết, nội dung không có state riêng nên index làm key là an toàn */}
        {messages.map((message, index) => (
          <ChatMessageBubble key={index} {...message} />
        ))}

        {pendingMessage && <ChatMessageBubble role="user" content={pendingMessage} />}

        {isSending && (
          <p className="text-xs text-slate-500">
            <i className="fa-solid fa-spinner fa-spin mr-1.5" />
            PetHub AI đang trả lời...
          </p>
        )}

        {errorMessage && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            <p>{errorMessage}</p>
            <button type="button" onClick={retry} className="mt-1 font-bold underline cursor-pointer">
              Gửi lại
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="flex items-end gap-2 p-3 bg-white border-t border-slate-200/80"
      >
        <textarea
          autoFocus
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Nội dung tin nhắn"
          placeholder="Nhập câu hỏi..."
          className="flex-1 resize-none px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isSending}
          aria-label="Gửi"
          className="w-10 h-10 shrink-0 rounded-xl bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <i className="fa-solid fa-paper-plane" />
        </button>
      </form>
    </section>
  )
}
