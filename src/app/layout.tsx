import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Outfit } from 'next/font/google'
import './globals.css'
import { QueryProvider } from '@/providers/QueryProvider'
import { AuthProvider } from '@/context/AuthContext'
import ChatWidget from '@/components/chatbot/ChatWidget'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  weight: ['300', '400', '500', '600', '700', '800'],
})

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  weight: ['400', '500', '600', '700', '800'],
})

export const metadata: Metadata = {
  title: 'PetHub - Nền tảng quản lý dịch vụ chăm sóc thú cưng',
  description: 'Nền tảng quản lý trải nghiệm dịch vụ chăm sóc thú cưng khép kín: Đặt lịch, Check-in, Pet Care Timeline, Báo cáo hình ảnh & Thanh toán.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="vi" className={`${plusJakartaSans.variable} ${outfit.variable} h-full antialiased`}>
      <head>
        {/* Font Awesome 6 qua CDN — giống cấu hình bên pethub-app/nuxt.config.ts */}
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-brand-500 selection:text-white">
        <QueryProvider>
          <AuthProvider>
            {children}
            <ChatWidget />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  )
}
