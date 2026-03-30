import { get, post } from '@/utils/request'

// ==================== 类型定义 ====================

export interface CreateGameDto {
  rangeMax: number
  maxAttempts: number
}

export interface GuessNumberDto {
  guessedNumber: number
}

export interface GameResult {
  gameId: string
  status: string
  isSuccess: boolean
  targetNumber: number
  attemptNumber: number
  maxAttempts: number
  cashReward: number
  fragmentReward: number
  experienceReward: number
  currentAttempts?: number
  hint?: string
  guessHistory: Array<{
    attemptNumber: number
    guessedNumber: number
    hint: string
    guessedAt?: string
  }>
}

export interface GameDetail {
  gameId: string
  status: string
  rangeMin: number
  rangeMax: number
  maxAttempts: number
  currentAttempts: number
  targetNumber: number | null
  rewardAmount: number
  fragmentReward: number
  experienceReward: number
  startedAt: string
  endedAt: string | null
  guessHistory: Array<{
    attemptNumber: number
    guessedNumber: number
    hint: string
    guessedAt?: string
  }>
}

export interface GameHistory {
  gameId: string
  status: string
  rangeMax: number
  maxAttempts: number
  currentAttempts: number
  rewardAmount: number
  fragmentReward: number
  startedAt: string
  endedAt: string | null
}

export interface GameRecord {
  gameId: string
  result: 'WON' | 'LOST' | 'ABANDONED' | 'PLAYING'
  targetNumber: number | null
  minNumber: number
  maxNumber: number
  attemptCount: number
  totalCost: number
  reward: number
  createdAt: string
  endedAt: string | null
}

export interface GameStats {
  totalGames: number
  winCount: number
  loseCount: number
  winRate: string
  totalRewards?: number
}

export interface UserAssets {
  balance: {
    balance: number
    frozenBalance: number
    totalIncome: number
    dailyIncome: number
    dailyWithdraw: number
  }
  fragments: {
    fragments: number
    totalEarned: number
    dailyEarned: number
  }
  lotteryChances: {
    chances: number
    totalEarned: number
    totalUsed: number
    dailyEarned: number
  }
}

export interface GameConfig {
  rangeMax: number
  maxAttempts: number
  rewardAmount: number
  successRate: number
  difficulty: number
}

export interface PageResult<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}

// ==================== API接口 ====================

export const gameApi = {
  /**
   * 创建游戏
   */
  createGame(data: CreateGameDto) {
    return post<{ gameId: string }>('/game/create', data, {
      showLoading: true,
      showError: true,
    })
  },

  /**
   * 提交猜测
   */
  guessNumber(gameId: string, data: GuessNumberDto) {
    return post<GameResult>(`/game/${gameId}/guess`, data, {
      showLoading: true,
      showError: true,
    })
  },

  /**
   * 查询游戏详情
   */
  getGameDetail(gameId: string) {
    return get<GameDetail>(`/game/${gameId}`)
  },

  /**
   * 放弃游戏
   */
  abandonGame(gameId: string) {
    return post<{ message: string }>(`/game/${gameId}/abandon`, {}, {
      showLoading: true,
      showError: true,
    })
  },

  /**
   * 查询游戏历史
   */
  getUserGameHistory(page: number = 1, pageSize: number = 20) {
    return get<PageResult<GameHistory>>('/game/history/list', {
      page,
      pageSize,
    })
  },

  /**
   * 获取游戏记录（新版）
   */
  getGameHistory(page: number = 1, pageSize: number = 20) {
    return get<PageResult<GameRecord>>('/game/records', {
      page,
      pageSize,
    })
  },

  /**
   * 获取游戏记录（支持筛选）
   */
  getGameRecords(page: number = 1, pageSize: number = 20, status?: string) {
    const params: Record<string, any> = {
      page,
      pageSize,
    }
    
    // 只在status有值时添加，避免传递undefined
    if (status && status !== 'ALL') {
      params.status = status
    }
    
    return get<PageResult<GameRecord>>('/game/records', params)
  },

  /**
   * 查询游戏统计
   */
  getUserGameStats() {
    return get<GameStats>('/game/stats/summary')
  },

  /**
   * 查询用户资产
   */
  getUserAssets() {
    return get<UserAssets>('/game/assets/summary')
  },

  /**
   * 获取游戏配置（根据范围计算）
   */
  getGameConfig(rangeMax: number) {
    return get<GameConfig[]>(`/game/config/calculate?rangeMax=${rangeMax}`)
  },
}
