import type { ChatMessage, User } from '@/types'

const STORAGE_KEY = 'pethub_chat_history'
/** Chỉ giữ các tin gần nhất để payload không phình to. Số chẵn để không cắt rời cặp hỏi - đáp. */
const MAX_MESSAGES = 30

interface StoredChat {
  userId: User['id']
  messages: ChatMessage[]
}

/**
 * Lịch sử chat lưu ở localStorage, kèm userId của chủ nhân.
 * Khác tài khoản thì coi như chưa có gì, tránh lẫn hội thoại khi dùng chung máy.
 */
export const chatHistoryStorage = {
  load(userId: User['id']): ChatMessage[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return []
      const stored = JSON.parse(raw) as StoredChat
      return stored?.userId === userId && Array.isArray(stored.messages) ? stored.messages : []
    } catch {
      return []
    }
  },
  /** Cắt bớt tin cũ, lưu lại và trả về danh sách đã cắt */
  save(userId: User['id'], messages: ChatMessage[]): ChatMessage[] {
    const recent = messages.slice(-MAX_MESSAGES)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ userId, messages: recent }))
    } catch {
      // Hết dung lượng hoặc trình duyệt chặn localStorage: vẫn chat được, chỉ không nhớ khi tải lại
    }
    return recent
  },
  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Trình duyệt chặn localStorage thì cũng không có gì để xóa
    }
  },
}
