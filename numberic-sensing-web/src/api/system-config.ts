import { get, post, put, del } from '@/utils/request'

export interface SystemConfig {
  id: string
  configKey: string
  configName: string
  configValue: Record<string, any>
  description?: string
  category?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateSystemConfigDto {
  configKey: string
  configName: string
  configValue: Record<string, any>
  description?: string
  category?: string
  isActive?: boolean
}

export interface UpdateSystemConfigDto {
  configName?: string
  configValue?: Record<string, any>
  description?: string
  category?: string
}

export interface QuerySystemConfigDto {
  category?: string
  isActive?: boolean
}

export const systemConfigApi = {
  /**
   * 获取所有配置（支持查询参数）
   */
  listConfigs(query?: QuerySystemConfigDto) {
    return get<SystemConfig[]>('/system-config', {
      params: query
    })
  },

  /**
   * 获取所有配置
   */
  getAllConfigs() {
    return get<SystemConfig[]>('/system-config')
  },

  /**
   * 获取单个配置
   */
  getConfig(id: string) {
    return get<SystemConfig>(`/system-config/${id}`)
  },

  /**
   * 根据配置键获取配置
   */
  getConfigByKey(key: string) {
    return get<any>(`/system-config/key/${key}`)
  },

  /**
   * 根据分类获取配置
   */
  getConfigsByCategory(category: string) {
    return get<SystemConfig[]>(`/system-config/category/${category}`)
  },

  /**
   * 创建配置
   */
  createConfig(data: CreateSystemConfigDto) {
    return post<SystemConfig>('/system-config', data, {
      showLoading: true,
      showError: true
    })
  },

  /**
   * 更新配置
   */
  updateConfig(configKey: string, data: UpdateSystemConfigDto) {
    return put<SystemConfig>(`/system-config/${configKey}`, data, {
      showLoading: true,
      showError: true
    })
  },

  /**
   * 删除配置
   */
  deleteConfig(configKey: string) {
    return del(`/system-config/${configKey}`, {
      showLoading: true,
      showError: true
    })
  },

  /**
   * 获取公开配置（不需要登录，实时从数据库获取）
   */
  getPublicConfig(key: string) {
    return get<any>(`/public/system-config/${key}`)
  },

  /**
   * 批量获取公开配置
   */
  getBatchPublicConfigs(keys: string[]) {
    return get<Record<string, any>>(`/public/system-config/batch/${keys.join(',')}`)
  },
}
