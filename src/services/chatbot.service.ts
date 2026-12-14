import { pethubFetch } from '@/utils/api'
import type { ChatRequest, ChatResponse } from '@/types'

export const chatbotService = {
  /** Gửi tin nhắn tới trợ lý AI. Backend không lưu hội thoại nên phải gửi kèm history. */
  sendMessage(data: ChatRequest) {
    return pethubFetch<ChatResponse>('/chatbot/chat', { method: 'POST', body: data })
  },
}
