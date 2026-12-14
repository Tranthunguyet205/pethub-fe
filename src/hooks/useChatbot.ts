import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { chatbotService } from '@/services/chatbot.service'
import { chatHistoryStorage } from '@/utils/chatHistory'
import type { ChatMessage, User } from '@/types'

function toErrorMessage(error: Error & { status?: number }): string {
  // Không có status = request chưa tới được server (mất mạng, backend tắt)
  if (!error.status) return 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.'
  // Thông báo gốc của 503 nhắc tới file .env, chỉ có ý nghĩa với dev
  if (error.status === 503) return 'Trợ lý AI đang tạm ngưng. Vui lòng quay lại sau.'
  return error.message
}

/**
 * Hội thoại với trợ lý AI của một người dùng.
 * `messages` chỉ chứa các cặp hỏi - đáp đã thành công. Tin đang gửi hoặc gửi lỗi nằm riêng ở
 * `pendingMessage`, nhờ vậy history gửi lên backend không bao giờ có câu hỏi bị bỏ lửng.
 */
export function useChatbot(userId: User['id']) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => chatHistoryStorage.load(userId))

  const mutation = useMutation({
    mutationFn: (message: string) => chatbotService.sendMessage({ message, history: messages }),
  })

  const send = (text: string) => {
    const message = text.trim()
    if (!message || mutation.isPending) return

    mutation.mutate(message, {
      // Đặt ở mutate() chứ không ở useMutation(): nếu người dùng đăng xuất khi đang chờ,
      // component đã unmount nên callback này không chạy và không ghi lại lịch sử vừa xóa.
      onSuccess: ({ reply }) => {
        setMessages(
          chatHistoryStorage.save(userId, [
            ...messages,
            { role: 'user', content: message },
            { role: 'model', content: reply },
          ])
        )
      },
    })
  }

  const retry = () => {
    if (mutation.isError) send(mutation.variables)
  }

  const reset = () => {
    chatHistoryStorage.clear()
    setMessages([])
    mutation.reset()
  }

  return {
    messages,
    pendingMessage: mutation.isPending || mutation.isError ? mutation.variables : null,
    isSending: mutation.isPending,
    errorMessage: mutation.error ? toErrorMessage(mutation.error) : null,
    send,
    retry,
    reset,
  }
}
