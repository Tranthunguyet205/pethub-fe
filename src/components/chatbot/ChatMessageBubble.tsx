import React from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatMessage } from '@/types'

// Tailwind preflight bỏ hết style mặc định của list nên phải khai báo lại cho nội dung Markdown
const markdownClass =
  'space-y-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-4 [&_ol]:space-y-1 [&_strong]:font-bold [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_a]:text-brand-700 [&_a]:underline [&_pre]:overflow-x-auto [&_th]:text-left [&_th]:font-bold [&_th]:bg-slate-50 [&_th]:whitespace-nowrap [&_td]:align-top [&_th]:px-2 [&_td]:px-2 [&_th]:py-1.5 [&_td]:py-1.5 [&_th]:border [&_td]:border [&_th]:border-slate-200 [&_td]:border-slate-200'

export default function ChatMessageBubble({ role, content }: ChatMessage) {
  if (role === 'user') {
    return (
      <div className="ml-auto w-fit max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-md bg-brand-600 text-white text-sm whitespace-pre-wrap break-words">
        {content}
      </div>
    )
  }

  return (
    <div
      className={`w-fit max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-white border border-slate-200/80 text-slate-800 text-sm break-words ${markdownClass}`}
    >
      {/* react-markdown không render HTML thô nên nội dung từ AI không chèn được script */}
      {/* remark-gfm: Gemini hay trả bảng giá dạng bảng Markdown, mặc định react-markdown không hỗ trợ */}
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Bảng thường rộng hơn khung chat nên cho cuộn ngang riêng phần bảng
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table className="min-w-[30rem] text-xs border-collapse">{children}</table>
            </div>
          ),
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </Markdown>
    </div>
  )
}
