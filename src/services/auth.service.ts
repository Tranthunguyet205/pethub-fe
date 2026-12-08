import { pethubFetch } from '@/utils/api'
import type {
  AuthMessageResponse,
  ForgotPasswordDto,
  LoginRequest,
  LoginResponse,
  ResetPasswordDto,
} from '@/types'

export const authService = {
  // Backend trả thẳng { user, accessToken, refreshToken }, không bọc { success, data }
  login: (data: LoginRequest) =>
    pethubFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: data,
    }),

  refreshToken: (refreshToken: string) =>
    pethubFetch<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    }),

  // Bước 1: xin OTP. Endpoint public, không cần token.
  forgotPassword: (data: ForgotPasswordDto) =>
    pethubFetch<AuthMessageResponse>('/auth/forgot-password', {
      method: 'POST',
      body: data,
    }),

  // Bước 2: gửi kèm email + OTP + mật khẩu mới. OTP chỉ dùng được 1 lần.
  resetPassword: (data: ResetPasswordDto) =>
    pethubFetch<AuthMessageResponse>('/auth/reset-password', {
      method: 'POST',
      body: data,
    }),
}
