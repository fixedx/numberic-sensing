import { get, post } from '@/utils/request'

export interface ShareCodeInfo {
  shareCode: string
  inviteCount: number
  inviteActiveCount: number
  todayInviteCount: number
  totalRewards: {
    lotteryChances: number
    fragments: number
  }
  shareUrl: string
}

export interface PosterInfo {
  posterUrl: string
  wxacodeUrl: string
  userStats: {
    inviteCount: number
  }
}

export interface InviteListItem {
  id: string
  inviteeId: string
  nickname: string
  avatarUrl?: string
  createdAt: string
  registerRewarded: boolean
  firstGameRewarded: boolean
  firstWithdrawRewarded: boolean
}

export interface InviteListResult {
  data: InviteListItem[]
  total: number
  page: number
  pageSize: number
  totalRewards: {
    lotteryChances: number
    fragments: number
  }
}

export interface LeaderboardItem {
  rank: number
  userId: string
  nickname: string
  avatarUrl?: string
  inviteCount: number
}

export interface LeaderboardResult {
  list: LeaderboardItem[]
  myRank: number
  myInviteCount: number
}

export const shareApi = {
  /**
   * 获取我的分享码
   */
  getMyCode() {
    return get<ShareCodeInfo>('/share/my-code')
  },

  /**
   * 生成分享海报
   */
  generatePoster() {
    return get<PosterInfo>('/share/poster', {}, {
      showLoading: true,
      loadingText: '生成中...'
    })
  },

  /**
   * 记录分享行为
   */
  recordShare(data: { shareType: 'FRIEND' | 'GROUP' | 'POSTER' }) {
    return post('/share/record', data)
  },

  /**
   * 处理邀请注册
   */
  handleInvite(data: { inviteCode: string; inviteeId: string }) {
    return post('/share/handle-invite', data)
  },

  /**
   * 首次游戏回调
   */
  firstGameCallback(data: { userId: string }) {
    return post('/share/first-game-callback', data)
  },

  /**
   * 查询我的邀请列表
   */
  getMyInvites(params: {
    status?: 'ALL' | 'ACTIVE' | 'INACTIVE'
    page?: number
    pageSize?: number
  }) {
    return get<InviteListResult>('/share/my-invites', params)
  },

  /**
   * 获取邀请排行榜
   */
  getLeaderboard(params: { period: 'WEEK' | 'MONTH'; limit?: number }) {
    return get<LeaderboardResult>('/share/leaderboard', params)
  }
}
