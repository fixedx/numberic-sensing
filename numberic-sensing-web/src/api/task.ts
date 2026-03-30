import { get, post } from '@/utils/request'

// ==================== 类型定义 ====================

export interface Task {
  taskId: string
  taskName: string
  taskDesc: string
  taskType: string
  triggerType: string
  targetProgress: number
  currentProgress: number
  isCompleted: boolean
  isRewarded: boolean
  icon: string
  rewards: {
    cashReward: number
    fragmentReward: number
    lotteryChanceReward: number
    experienceReward: number
  }
}

export interface ClaimRewardResult {
  message: string
  rewards: {
    cashReward: number
    fragmentReward: number
    lotteryChanceReward: number
    experienceReward: number
  }
}

// ==================== API接口 ====================

export const taskApi = {
  /**
   * 查询任务列表
   */
  getTaskList(taskType: string = 'DAILY') {
    return get<Task[]>('/task/list', { taskType })
  },

  /**
   * 领取任务奖励
   */
  claimReward(taskId: string) {
    return post<ClaimRewardResult>(`/task/${taskId}/claim`, {}, {
      showLoading: true,
      showError: true,
    })
  },
}
