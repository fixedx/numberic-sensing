import { get, post } from '@/utils/request'

// ==================== 类型定义 ====================

export interface SignInResult {
  message: string
  consecutiveDays: number
  fragmentReward: number
  lotteryChanceReward: number
  cashReward: number
}

export interface SignInStatus {
  hasSigned: boolean
  consecutiveDays: number
}

export interface SignInRewardItem {
  dayInCycle: number
  fragments: number
  chances: number
}

export type SignInReward = SignInRewardItem[]

export interface AdWatchResult {
  message: string
  fragmentReward: number
  lotteryChanceReward: number
  totalWatchCount: number
}

export interface AdWatchStatus {
  watchCount: number
  maxCount: number
  remainingCount: number
}

export interface ExchangeResult {
  message: string
  usedFragments?: number
  gainedChances?: number
  gainedCash?: number
}

// ==================== API接口 ====================

export const welfareApi = {
  /**
   * 每日签到
   */
  dailySignIn() {
    return post<SignInResult>('/welfare/sign-in', {}, {
      showLoading: true,
      showError: true,
    })
  },

  /**
   * 查询签到状态
   */
  getSignInStatus() {
    return get<SignInStatus>('/welfare/sign-in/status')
  },

  /**
   * 获取当前签到奖励（预览）
   */
  getSignInReward() {
    return get<SignInReward>('/welfare/sign-in/reward')
  },

  /**
   * 观看广告获得奖励
   */
  watchAdReward() {
    return post<AdWatchResult>('/welfare/watch-ad', {}, {
      showLoading: true,
      showError: true,
    })
  },

  /**
   * 查询广告观看状态
   */
  getAdWatchStatus() {
    return get<AdWatchStatus>('/welfare/watch-ad/status')
  },

  /**
   * 碎片兑换抽奖机会
   */
  exchangeFragmentToChance(count: number = 1) {
    return post<ExchangeResult>('/welfare/exchange/chance', { count }, {
      showLoading: true,
      showError: true,
    })
  },

  /**
   * 碎片兑换现金
   */
  exchangeFragmentToCash(fragmentCount: number) {
    return post<ExchangeResult>('/welfare/exchange/cash', { fragmentCount }, {
      showLoading: true,
      showError: true,
    })
  },
}
