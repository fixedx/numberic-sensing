import { post } from '@/utils/request'

/**
 * 管理员登录请求参数
 */
export interface AdminLoginDto {
  username: string
  password: string
}

/**
 * 管理员登录响应
 */
export interface AdminLoginResponse {
  token: string
  userInfo: {
    username: string
    isAdmin: boolean
  }
}

/**
 * 管理员相关 API
 */
export const adminApi = {
  /**
   * 管理员登录
   */
  login(data: AdminLoginDto) {
    return post<AdminLoginResponse>('/auth/admin-login', data, {
      showError: true,
    })
  },
}
