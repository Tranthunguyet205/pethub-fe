'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthQueries } from '@/hooks/useAuthQueries'

/**
 * Trang quên mật khẩu — 2 bước trên cùng một route (chưa port sang Vue, xem PORT_TO_VUE.md).
 *
 * Bước 1  POST /auth/forgot-password  { email }                        → { message }
 * Bước 2  POST /auth/reset-password   { email, otp, newPassword }      → { message }
 *
 * Giữ cả 2 bước trong một trang vì backend yêu cầu gửi LẠI email ở bước 2;
 * tách route sẽ phải đẩy email qua query string (lộ email trên URL) hoặc bắt nhập lại.
 */

/** Khớp resetOtpExpiresAt = now + 15 phút bên backend (auth.service.ts) */
const OTP_TTL_SECONDS = 15 * 60

/** Khớp @MinLength(6) của ResetPasswordDto.newPassword */
const MIN_PASSWORD_LENGTH = 6

type Step = 'email' | 'otp' | 'done'

/**
 * Lỗi validate của NestJS trả `message` là MẢNG chuỗi, không phải chuỗi.
 * Render thẳng mảng ra JSX sẽ dính các câu vào nhau không có dấu cách.
 */
function extractErrorMessage(err: any, fallback: string): string {
  const raw = err?.data?.message ?? err?.message
  if (Array.isArray(raw)) return raw.filter(Boolean).join('. ')
  if (typeof raw === 'string' && raw.trim()) return raw
  return fallback
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export default function ForgotPasswordPage() {
  const router = useRouter()
  const { forgotPasswordMutation, resetPasswordMutation } = useAuthQueries()

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [noticeMessage, setNoticeMessage] = useState('')

  // Mốc hết hạn OTP (epoch ms) + đồng hồ chạy mỗi giây để hiện số đếm ngược.
  // `now` PHẢI khởi tạo bằng 0, không được Date.now(): next.config có cacheComponents: true
  // nên Next prerender cả Client Component, gặp Date.now() lúc render là chặn build
  // ("unstable value `Date.now()` in a Client Component"). Giá trị thật được nạp trong
  // effect và trong handler — chỗ không chạy khi prerender.
  const [otpExpiresAt, setOtpExpiresAt] = useState<number | null>(null)
  const [now, setNow] = useState(0)

  const isRequestingOtp = forgotPasswordMutation.isPending
  const isResetting = resetPasswordMutation.isPending

  // Chỉ chạy interval khi đang ở bước nhập OTP — tránh tick vô ích ở bước 1 và lúc xong.
  useEffect(() => {
    if (step !== 'otp' || otpExpiresAt === null) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [step, otpExpiresAt])

  const secondsLeft = useMemo(() => {
    if (otpExpiresAt === null) return 0
    return Math.max(0, Math.ceil((otpExpiresAt - now) / 1000))
  }, [otpExpiresAt, now])

  const isOtpExpired = step === 'otp' && otpExpiresAt !== null && secondsLeft === 0

  /** Bước 1 — xin mã OTP. Dùng lại cho cả nút "Gửi lại mã" ở bước 2. */
  const requestOtp = (targetEmail: string) => {
    setErrorMessage('')
    setNoticeMessage('')

    const trimmed = targetEmail.trim().toLowerCase()
    if (!trimmed) {
      setErrorMessage('Vui lòng nhập email đã đăng ký')
      return
    }

    forgotPasswordMutation.mutate(
      { email: trimmed },
      {
        onSuccess: (response) => {
          setEmail(trimmed)
          setOtp('')
          setOtpExpiresAt(Date.now() + OTP_TTL_SECONDS * 1000)
          setNow(Date.now())
          setStep('otp')
          // Backend trả câu chung chung cho cả email tồn tại và không tồn tại.
          setNoticeMessage(
            response?.message ||
              'Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi.'
          )
        },
        onError: (err: any) => {
          setErrorMessage(
            extractErrorMessage(err, 'Không gửi được mã OTP. Vui lòng thử lại sau.')
          )
        },
      }
    )
  }

  const handleSubmitEmail = (e: React.FormEvent) => {
    e.preventDefault()
    requestOtp(email)
  }

  /** Bước 2 — xác thực OTP và đặt mật khẩu mới */
  const handleSubmitReset = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setNoticeMessage('')

    if (!/^\d{6}$/.test(otp)) {
      setErrorMessage('Mã OTP phải gồm đúng 6 chữ số')
      return
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(`Mật khẩu mới phải có tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`)
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu nhập lại không khớp')
      return
    }
    if (isOtpExpired) {
      setErrorMessage('Mã OTP đã hết hạn, vui lòng bấm "Gửi lại mã" để nhận mã mới')
      return
    }

    resetPasswordMutation.mutate(
      { email, otp, newPassword },
      {
        onSuccess: () => {
          setStep('done')
          setOtpExpiresAt(null)
          setOtp('')
          setNewPassword('')
          setConfirmPassword('')
        },
        onError: (err: any) => {
          // OTP sai / hết hạn / đã dùng đều về 400 kèm message tiếng Việt từ backend.
          setErrorMessage(
            extractErrorMessage(err, 'Không đặt lại được mật khẩu. Vui lòng thử lại.')
          )
        },
      }
    )
  }

  // Đổi mật khẩu xong thì tự về trang đăng nhập, vẫn để link bấm tay nếu không muốn chờ.
  useEffect(() => {
    if (step !== 'done') return
    const timer = setTimeout(() => router.push('/login'), 3000)
    return () => clearTimeout(timer)
  }, [step, router])

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-md w-full space-y-6 bg-white p-8 rounded-3xl border border-slate-200 shadow-xl">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-brand-600 text-white flex items-center justify-center mx-auto text-2xl shadow-lg">
            🔑
          </div>
          <h2 className="text-2xl font-extrabold font-display text-slate-900 tracking-tight">
            {step === 'done' ? 'Đổi mật khẩu thành công' : 'Quên mật khẩu'}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {step === 'email' &&
              'Nhập email đã đăng ký, chúng tôi sẽ gửi mã OTP 6 chữ số để bạn đặt lại mật khẩu.'}
            {step === 'otp' && (
              <>
                Nhập mã OTP đã gửi tới{' '}
                <span className="font-bold text-slate-700">{email}</span> kèm mật khẩu mới.
              </>
            )}
            {step === 'done' && 'Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.'}
          </p>
        </div>

        {/* Chỉ báo bước — ẩn khi đã xong */}
        {step !== 'done' && (
          <div className="flex items-center gap-2 text-[11px] font-bold">
            <div className="flex-1 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white flex items-center justify-center">
                1
              </span>
              <span className="text-slate-700">Nhập email</span>
            </div>
            <div
              className={`flex-1 flex items-center gap-2 ${
                step === 'otp' ? '' : 'opacity-40'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  step === 'otp' ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}
              >
                2
              </span>
              <span className="text-slate-700">Xác thực OTP</span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2.5">
            <span className="text-sm mt-0.5">⚠️</span>
            <div className="flex-1 font-medium text-xs leading-relaxed">{errorMessage}</div>
            <button
              type="button"
              onClick={() => setErrorMessage('')}
              className="text-rose-400 hover:text-rose-700 text-xs font-bold ml-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {noticeMessage && (
          <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-800 flex items-start gap-2.5">
            <span className="text-sm mt-0.5">📧</span>
            <div className="flex-1 font-medium text-xs leading-relaxed">
              {noticeMessage}
              <div className="text-[11px] text-sky-600 font-normal mt-1">
                Kiểm tra cả hộp thư Spam / Quảng cáo nếu chưa thấy email.
              </div>
            </div>
          </div>
        )}

        {/* ── BƯỚC 1: nhập email ─────────────────────────────── */}
        {step === 'email' && (
          <form onSubmit={handleSubmitEmail} className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Email đã đăng ký *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@pethub.vn"
                required
                autoComplete="email"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={isRequestingOtp}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-xs shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isRequestingOtp ? (
                <>
                  <span className="animate-spin text-sm">⏳</span>
                  <span>Đang gửi mã...</span>
                </>
              ) : (
                <span>Gửi mã OTP</span>
              )}
            </button>
          </form>
        )}

        {/* ── BƯỚC 2: OTP + mật khẩu mới ──────────────────────── */}
        {step === 'otp' && (
          <form onSubmit={handleSubmitReset} className="space-y-4 text-xs">
            <div>
              <div className="flex items-baseline justify-between mb-1">
                <label className="font-bold text-slate-700">Mã OTP (6 chữ số) *</label>
                {isOtpExpired ? (
                  <span className="text-[11px] font-bold text-rose-600">Mã đã hết hạn</span>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-400">
                    Còn hiệu lực {formatCountdown(secondsLeft)}
                  </span>
                )}
              </div>
              <input
                type="text"
                value={otp}
                // Chỉ nhận chữ số: tránh người dùng dán cả khoảng trắng hoặc dấu gạch
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-center text-lg font-bold tracking-[0.5em] font-mono"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Mật khẩu mới *</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                autoComplete="new-password"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-xs font-mono"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Nhập lại mật khẩu mới *</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-xs font-mono"
              />
              {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">
                  Mật khẩu nhập lại không khớp
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isResetting}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-xs shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isResetting ? (
                <>
                  <span className="animate-spin text-sm">⏳</span>
                  <span>Đang đặt lại mật khẩu...</span>
                </>
              ) : (
                <span>Đặt lại mật khẩu</span>
              )}
            </button>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('email')
                  setErrorMessage('')
                  setNoticeMessage('')
                  setOtpExpiresAt(null)
                }}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                ← Đổi email khác
              </button>
              <button
                type="button"
                onClick={() => requestOtp(email)}
                disabled={isRequestingOtp}
                className="text-[11px] font-bold text-brand-600 hover:underline disabled:opacity-50 cursor-pointer"
              >
                {isRequestingOtp ? 'Đang gửi lại...' : 'Gửi lại mã'}
              </button>
            </div>
          </form>
        )}

        {/* ── XONG ─────────────────────────────────────────────── */}
        {step === 'done' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-2.5">
              <span className="text-base mt-0.5">✅</span>
              <div className="text-xs font-medium leading-relaxed">
                Mật khẩu của tài khoản <span className="font-bold">{email}</span> đã được đổi.
                Đang chuyển về trang đăng nhập...
              </div>
            </div>
            <Link
              href="/login"
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-brand-600 text-white font-bold text-xs shadow-lg transition-colors flex items-center justify-center cursor-pointer"
            >
              Đăng nhập ngay
            </Link>
          </div>
        )}

        {step !== 'done' && (
          <p className="text-center text-[11px] text-slate-500 pt-1">
            Nhớ ra mật khẩu rồi?{' '}
            <Link href="/login" className="font-bold text-brand-600 hover:underline">
              Quay lại đăng nhập
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
