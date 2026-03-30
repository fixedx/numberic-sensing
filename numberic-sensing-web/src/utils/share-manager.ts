/**
 * 微信小程序分享工具
 * 支持分享到聊天、朋友圈
 */

// 分享配置
interface ShareConfig {
  title: string
  path?: string
  imageUrl?: string
}

// 分享类型
export type ShareType = 'friend' | 'timeline'

/**
 * 调用微信小程序分享
 * @param type 分享类型
 * @param config 分享配置
 * @returns Promise<boolean> 是否分享成功
 */
export async function showShareMenu(
  type: ShareType = 'friend',
  config?: ShareConfig
): Promise<boolean> {
  return new Promise((resolve) => {
    // #ifdef MP-WEIXIN
    try {
      // 设置分享内容
      if (config) {
        uni.showShareMenu({
          withShareTicket: true,
          menus: type === 'timeline' 
            ? ['shareAppMessage', 'shareTimeline']
            : ['shareAppMessage']
        })
      }

      // 调用分享面板
      uni.showShareMenu({
        success: () => {
          console.log('分享菜单显示成功')
          resolve(true)
        },
        fail: (err: any) => {
          console.error('分享菜单显示失败:', err)
          resolve(false)
        }
      })
    } catch (error) {
      console.error('分享功能异常:', error)
      resolve(false)
    }
    // #endif

    // #ifndef MP-WEIXIN
    console.warn('当前环境不支持微信分享功能')
    // H5环境模拟分享成功
    uni.showToast({
      title: '分享成功（模拟）',
      icon: 'success'
    })
    setTimeout(() => resolve(true), 1000)
    // #endif
  })
}

/**
 * 触发分享（用于按钮点击）
 * 微信小程序需要配合 onShareAppMessage 使用
 */
export function triggerShare() {
  // #ifdef MP-WEIXIN
  // 微信小程序通过右上角菜单分享
  uni.showModal({
    title: '分享提示',
    content: '请点击右上角"..."按钮，选择"转发"分享给好友',
    showCancel: false,
    confirmText: '知道了'
  })
  // #endif

  // #ifndef MP-WEIXIN
  uni.showToast({
    title: '分享功能仅在微信小程序中可用',
    icon: 'none'
  })
  // #endif
}

/**
 * 生成分享内容配置
 * 统一使用邀请页面的分享文案和图片
 * 会自动从本地缓存获取邀请码（如果已登录）
 */
export function getShareConfig(): ShareConfig {
  // 每次调用都配置分享菜单（因为是页面级别的）
  setupShareMessage()
  
  const basePath = '/pages/loading/index'
  
  // 自动获取邀请码（从本地缓存）
  const inviteCode = getInviteCode()
  const path = inviteCode ? `${basePath}?inviteCode=${inviteCode}` : basePath
  
  return {
    title: '[有人@你] 登录即送免费机会，我已经赢了，就差你了！',
    path,
    imageUrl: '/static/share.png'
  }
}

/**
 * 从本地缓存获取邀请码
 */
function getInviteCode(): string | undefined {
  try {
    const shareCodeInfo = uni.getStorageSync('shareCodeInfo')
    if (shareCodeInfo) {
      const info = typeof shareCodeInfo === 'string' ? JSON.parse(shareCodeInfo) : shareCodeInfo
      return info.shareCode
    }
  } catch (e) {
    console.error('获取邀请码失败:', e)
  }
  return undefined
}

/**
 * 缓存分享码信息（在获取分享码后调用）
 * @param shareCode 分享码
 */
export function cacheShareCode(shareCode: string) {
  try {
    uni.setStorageSync('shareCodeInfo', JSON.stringify({ shareCode }))
  } catch (e) {
    console.error('缓存分享码失败:', e)
  }
}

/**
 * 配置分享菜单（每个页面都需要调用）
 */
function setupShareMessage() {
  // #ifdef MP-WEIXIN
  // 设置右上角分享按钮
  uni.showShareMenu({
    withShareTicket: true,
    menus: ['shareAppMessage']
  })
  // #endif
}

/**
 * 使用示例：
 * 
 * // 在页面 setup 中
 * import { getShareConfig, triggerShare, cacheShareCode } from '@/utils/share-manager'
 * import { onShareAppMessage } from '@dcloudio/uni-app'
 * 
 * // 配置分享内容（自动配置分享菜单，自动获取邀请码）
 * onShareAppMessage(() => getShareConfig())
 * 
 * // 获取分享码后缓存（在 invite 页面或登录成功后调用）
 * const shareCode = await shareApi.getMyCode()
 * cacheShareCode(shareCode.shareCode)
 * 
 * // 按钮点击时
 * const handleShare = () => {
 *   triggerShare()  // 提示用户点击右上角分享
 * }
 */
