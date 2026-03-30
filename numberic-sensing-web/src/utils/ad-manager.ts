/**
 * 小程序广告管理工具
 * 支持微信小程序激励视频广告
 */

// 广告配置
interface AdConfig {
  adUnitId: string // 广告单元ID
}

// 广告错误
export class AdError extends Error {
  code: number
  
  constructor(message: string, code: number) {
    super(message)
    this.name = 'AdError'
    this.code = code
  }
}

// 广告管理器类
class AdManager {
  private rewardedVideoAd: any = null
  private adUnitId: string = ''
  private isLoaded: boolean = false
  private isShowing: boolean = false

  /**
   * 初始化激励视频广告
   * @param adUnitId 广告单元ID
   */
  init(adUnitId: string) {
    this.adUnitId = adUnitId

    // #ifdef MP-WEIXIN
    if (typeof uni.createRewardedVideoAd === 'function') {
      this.rewardedVideoAd = uni.createRewardedVideoAd({
        adUnitId: this.adUnitId
      })

      // 监听广告加载
      this.rewardedVideoAd.onLoad(() => {
        console.log('广告加载成功')
        this.isLoaded = true
      })

      // 监听广告加载失败
      this.rewardedVideoAd.onError((err: any) => {
        console.error('广告加载失败:', err)
        this.isLoaded = false
      })

      // 监听广告关闭
      this.rewardedVideoAd.onClose((res: any) => {
        this.isShowing = false
        console.log('广告关闭:', res)
      })
    } else {
      console.warn('当前环境不支持激励视频广告')
    }
    // #endif

    // #ifndef MP-WEIXIN
    console.warn('仅微信小程序支持激励视频广告')
    // #endif
  }

  /**
   * 显示激励视频广告
   * @returns Promise<boolean> 是否观看完成（true=完整观看，false=未完整观看）
   */
  async show(): Promise<boolean> {
    return new Promise((resolve, reject) => {
      // #ifdef MP-WEIXIN
      if (!this.rewardedVideoAd) {
        reject(new AdError('广告未初始化，请先调用 init()', 1001))
        return
      }

      if (this.isShowing) {
        reject(new AdError('广告正在播放中', 1002))
        return
      }

      this.isShowing = true

      // 监听广告关闭（单次）
      const handleClose = (res: any) => {
        this.isShowing = false
        this.rewardedVideoAd.offClose(handleClose)

        // 判断是否完整观看
        if (res && res.isEnded) {
          console.log('广告播放完成，发放奖励')
          resolve(true)
        } else {
          console.log('广告未播放完成')
          resolve(false)
        }
      }

      this.rewardedVideoAd.onClose(handleClose)

      // 显示广告
      this.rewardedVideoAd.show().catch((err: any) => {
        this.isShowing = false
        this.rewardedVideoAd.offClose(handleClose)

        // 广告加载失败，尝试重新加载
        if (err.errCode === 2004) {
          console.log('广告未加载，尝试重新加载...')
          this.rewardedVideoAd.load()
            .then(() => {
              console.log('重新加载成功，再次尝试播放')
              return this.rewardedVideoAd.show()
            })
            .then(() => {
              console.log('广告播放成功')
            })
            .catch((loadErr: any) => {
              reject(new AdError(`广告加载失败: ${loadErr.errMsg}`, loadErr.errCode))
            })
        } else {
          reject(new AdError(`广告显示失败: ${err.errMsg}`, err.errCode))
        }
      })
      // #endif

      // #ifndef MP-WEIXIN
      reject(new AdError('当前环境不支持激励视频广告', 1000))
      // #endif
    })
  }

  /**
   * 预加载广告
   */
  async preload() {
    // #ifdef MP-WEIXIN
    if (this.rewardedVideoAd && !this.isLoaded) {
      try {
        await this.rewardedVideoAd.load()
        console.log('广告预加载成功')
      } catch (err: any) {
        console.error('广告预加载失败:', err)
      }
    }
    // #endif
  }

  /**
   * 销毁广告实例
   */
  destroy() {
    // #ifdef MP-WEIXIN
    if (this.rewardedVideoAd) {
      this.rewardedVideoAd.destroy()
      this.rewardedVideoAd = null
      this.isLoaded = false
      this.isShowing = false
      console.log('广告实例已销毁')
    }
    // #endif
  }

  /**
   * 检查广告是否可用
   */
  isAvailable(): boolean {
    // #ifdef MP-WEIXIN
    return !!this.rewardedVideoAd
    // #endif

    // #ifndef MP-WEIXIN
    return false
    // #endif
  }
}

// 导出单例
export const adManager = new AdManager()

/**
 * 使用示例：
 * 
 * // 1. 初始化（在 App.vue 或首页）
 * import { adManager } from '@/utils/ad-manager'
 * adManager.init('adunit-xxxxxxxxxxxxxxxx')
 * 
 * // 2. 显示广告
 * try {
 *   const isCompleted = await adManager.show()
 *   if (isCompleted) {
 *     // 用户完整观看，发放奖励
 *     await welfareApi.watchAdReward()
 *   } else {
 *     // 用户未完整观看
 *     uni.showToast({ title: '请完整观看广告', icon: 'none' })
 *   }
 * } catch (error) {
 *   console.error('广告播放失败:', error)
 * }
 * 
 * // 3. 预加载（可选，提升用户体验）
 * adManager.preload()
 */
