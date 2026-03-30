import { http } from '@/utils/request'

/**
 * 微信登录参数
 */
export interface WechatLoginParams {
  code: string
  nickname?: string
  avatar?: string
  gender?: string
  country?: string
  province?: string
  city?: string
  shareCode?: string  // 邀请码
}

/**
 * 管理员登录参数
 */
export interface AdminLoginParams {
  username: string
  password: string
}

/**
 * 机构登录参数
 */
export interface InstitutionLoginParams {
  username: string
  password: string
}

/**
 * 登录响应数据
 */
export interface LoginResponse {
  token: string
  userInfo: {
    id: string
    openid: string
    nickname: string
    avatar?: string
    institutionId?: string  // 机构ID（机构登录时返回）
    isAdmin?: boolean
  }
}

/**
 * 用户信息
 */
export interface UserInfo {
  id: string
  openid: string
  nickname: string
  avatar?: string
  gender?: string
  country?: string
  province?: string
  city?: string
  isActive: boolean
  isAdmin?: boolean
  createdAt: string
}

/**
 * 认证相关 API
 */
export const authApi = {
  /**
   * 微信小程序登录
   */
  wechatLogin(params: WechatLoginParams) {
    return http.post<LoginResponse>('/auth/wechat-login', params)
  },

  /**
   * 管理员登录
   */
  adminLogin(params: AdminLoginParams) {
    return http.post<LoginResponse>('/auth/admin-login', params)
  },

  /**
   * 机构登录
   */
  institutionLogin(params: InstitutionLoginParams) {
    return http.post<LoginResponse>('/auth/institution-login', params)
  },

  /**
   * 获取当前用户信息
   */
  getUserInfo() {
    return http.get<UserInfo>('/auth/profile')
  },

  /**
   * 更新用户信息
   */
  updateProfile(data: { nickname?: string; avatar?: string }) {
    return http.post<UserInfo>('/auth/update-profile', data, {
      showLoading: true,
      showSuccess: true,
      successMessage: '更新成功'
    })
  }
}
