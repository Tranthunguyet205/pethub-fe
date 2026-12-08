// User roles & mappings (RBAC)
export type UserRole = 'ADMIN' | 'STAFF' | 'OWNER'

export const UserRoleMapping: Record<UserRole, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/staff/dashboard',
  OWNER: '/dashboard',
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  user: User
  accessToken: string
  refreshToken: string
}

/** POST /auth/forgot-password — xin mã OTP 6 chữ số gửi về email */
export interface ForgotPasswordDto {
  email: string
}

/** POST /auth/reset-password — xác thực OTP và đặt mật khẩu mới */
export interface ResetPasswordDto {
  email: string
  otp: string
  newPassword: string
}

/**
 * Hai endpoint quên mật khẩu chỉ trả { message }, không bọc { success, data }.
 * Lưu ý: forgot-password LUÔN trả cùng một câu dù email có tồn tại hay không
 * (backend cố ý làm vậy để không lộ email nào đã đăng ký) — đừng dựa vào
 * message này để kết luận là mail đã gửi thật.
 */
export interface AuthMessageResponse {
  message: string
}

export interface UserQueryParams {
  page?: number
  limit?: number
  role?: UserRole | 'ALL'
  search?: string
}

export interface CreateUserDto {
  fullName: string
  email: string
  phoneNumber: string
  role: 'OWNER' | 'STAFF' | 'ADMIN'
  password?: string
  specialty?: string
  avatar?: File | null
}

export interface UpdateUserDto {
  fullName?: string
  phoneNumber?: string
  role?: UserRole
  specialty?: string | null
  avatar?: File | null
  avatarUrl?: string | null
}

export interface UpdateProfileDto {
  fullName?: string
  phoneNumber?: string
  avatar?: File | null
}

export interface ChangePasswordDto {
  oldPassword: string
  newPassword: string
}

/** GET /users/stats — số lượng người dùng theo vai trò (toàn hệ thống) */
export interface UserStats {
  total: number
  owners: number
  staffs: number
  admins: number
}

export interface User {
  id: string | number
  fullName: string
  email: string
  phoneNumber: string
  role: UserRole
  petCount?: number
  specialty?: string | null
  isDelete?: boolean
  status?: 'ACTIVE' | 'INACTIVE'
  avatarUrl?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ApiResponse<T> {
  success: boolean
  message?: string
  data: T
  meta?: Pagination
}
