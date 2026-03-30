import { get, post } from '@/utils/request'
import type { PageResult } from './game'

// ==================== 类型定义 ====================

export interface CreateWithdrawDto {
  amount: number
  withdrawType: string
}

export interface WithdrawRecord {
  withdrawId: string
  amount: number
  withdrawType: string
  status: string
  failureReason?: string
  createdAt: string
  completedAt?: string
  metadata?: {
    package_info?: string
    transfer_bill_no?: string
    state?: string
  }
}

// ==================== API接口 ====================

export const withdrawApi = {
  /**
   * 申请提现
   */
  createWithdraw(data: CreateWithdrawDto) {
    return post<{ withdrawId: string; message: string; packageInfo?: string }>('/withdraw/create', data, {
      showLoading: true,
      showError: true,
    })
  },

  /**
   * 查询提现记录
   */
  getWithdrawRecords(page: number = 1, pageSize: number = 20) {
    return get<PageResult<WithdrawRecord>>('/withdraw/records', {
      page,
      pageSize,
    })
  },

  /**
   * 查询今日已提现金额
   */
  getTodayWithdrawAmount() {
    return get<{ amount: number }>('/withdraw/today-amount')
  },
}
