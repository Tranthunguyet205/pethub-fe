import { useMutation } from '@tanstack/react-query'
import { authService } from '@/services/auth.service'
import type { ForgotPasswordDto, LoginRequest, ResetPasswordDto } from '@/types'

export const authQueryKeys = {
  login: ['auth', 'login'] as const,
  forgotPassword: ['auth', 'forgot-password'] as const,
  resetPassword: ['auth', 'reset-password'] as const,
}

export function useAuthQueries() {
  const loginMutation = useMutation({
    mutationKey: authQueryKeys.login,
    mutationFn: (data: LoginRequest) => authService.login(data),
  })

  const forgotPasswordMutation = useMutation({
    mutationKey: authQueryKeys.forgotPassword,
    mutationFn: (data: ForgotPasswordDto) => authService.forgotPassword(data),
  })

  const resetPasswordMutation = useMutation({
    mutationKey: authQueryKeys.resetPassword,
    mutationFn: (data: ResetPasswordDto) => authService.resetPassword(data),
  })

  return {
    loginMutation,
    forgotPasswordMutation,
    resetPasswordMutation,
  }
}
