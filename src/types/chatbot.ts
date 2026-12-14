/** 'user' là người dùng, 'model' là câu trả lời của AI */
export type ChatRole = 'user' | 'model'

/**
 * Một phần tử trong `history` của POST /chatbot/chat.
 * Backend bật forbidNonWhitelisted nên thêm field nào khác (id, timestamp...) là bị 400.
 */
export interface ChatMessage {
  role: ChatRole
  content: string
}

export interface ChatRequest {
  message: string
  history?: ChatMessage[]
}

export interface ChatResponse {
  /** Nội dung trả lời, có thể chứa Markdown */
  reply: string
  timestamp: string
  model: string
}
