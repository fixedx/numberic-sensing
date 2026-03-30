import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('user_balance')
export class UserBalanceEntity extends BaseEntity {
  @Column({ type: 'text', unique: true, comment: '用户ID' })
  user_id: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    comment: '可用余额（元）',
  })
  balance: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    comment: '冻结余额（提现中）',
  })
  frozen_balance: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    comment: '累计收入（元）',
  })
  total_income: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    comment: '今日收入（元）',
  })
  daily_income: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    comment: '今日已提现（元）',
  })
  daily_withdraw: number;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    comment: '最后收入时间',
  })
  last_income_at?: Date;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展数据' })
  metadata?: Record<string, any>;
}
