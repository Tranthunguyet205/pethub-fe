import React from 'react'
import Markdown from 'react-markdown'
import type { ChatMessage } from '@/types'

// Tailwind preflight bỏ hết style mặc định của list nên phải khai báo lại cho nội dung Markdown
const markdownClass =
  'space-y-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-4 [&_ol]:space-y-1 [&_strong]:font-bold [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_a]:text-brand-700 [&_a]:underline [&_pre]:overflow-x-auto'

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
      <Markdown
        components={{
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
