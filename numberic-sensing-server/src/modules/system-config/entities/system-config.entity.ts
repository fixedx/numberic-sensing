import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('system_config')
@Index('idx_system_config_key', ['configKey'], { unique: true })
export class SystemConfigEntity extends BaseEntity {
  @Column({ type: 'text', name: 'config_key', unique: true, comment: '配置键' })
  configKey: string;

  @Column({ type: 'text', name: 'config_name', comment: '配置名称' })
  configName: string;

  @Column({ type: 'jsonb', name: 'config_value', comment: '配置值' })
  configValue: Record<string, any>;

  @Column({ type: 'text', nullable: true, comment: '配置描述' })
  description?: string;

  @Column({ type: 'text', nullable: true, comment: '配置分组' })
  category?: string;
}

/**
 * 系统配置类型定义
 */

// 签到奖励配置
export interface SignInRewardConfig {
  // 每日签到奖励
  dailyFragments: number; // 碎片数量
  dailyChances: number; // 游戏机会数量
  // 连续签到额外奖励
  consecutiveDays: {
    days: number; // 连续天数
    bonusFragments: number; // 额外碎片
    bonusChances: number; // 额外机会
  }[];
}

// 分享奖励配置
export interface ShareRewardConfig {
  // 好友注册奖励
  friendRegister: {
    inviterChances: number; // 邀请人获得的机会
  };
  // 首次游戏奖励
  firstGame: {
    inviterChances: number; // 邀请人额外获得
  };
  // 首次提现奖励
  firstWithdraw: {
    inviterFragments: number; // 邀请人获得的碎片
  };
}

// 首次登录奖励配置
export interface FirstLoginRewardConfig {
  chances: number; // 新用户首次登录获得的机会数
}

// 广告奖励配置
export interface AdRewardConfig {
  fragmentsPerAd: number; // 每次广告获得碎片数
}

// 提现配置
export interface WithdrawConfig {
  minAmount: number; // 最小提现金额（元）
  maxAmount: number; // 最大提现金额（元）
  dailyLimit: number; // 每日提现次数限制
  dailyAmountLimit: number; // 每日提现金额限制（元）
  feeRate: number; // 手续费率（0-1）
}

// 任务奖励配置
export interface TaskRewardConfig {
  [taskKey: string]: {
    chances?: number; // 游戏机会
    fragments?: number; // 碎片数量
  };
}

// 碎片兑换配置
export interface FragmentExchangeConfig {
  // 碎片兑换游戏机会
  toChances: {
    fragmentCost: number; // 消耗碎片数
    chances: number; // 获得机会数
  };
}

// 游戏机会获取配置
export interface ChanceAcquisitionConfig {
  primaryMethod: 'share' | 'ad'; // 主要获取方式
  shareMethod: {
    enabled: boolean; // 是否启用
    chancesPerShare: number; // 每次分享获得机会数
    description: string;
  };
  adMethod: {
    enabled: boolean; // 是否启用
    chancesPerAd: number; // 每次观看广告获得机会数
    description: string;
  };
}
