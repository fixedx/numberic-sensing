import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('withdraw_records')
export class WithdrawRecordEntity extends BaseEntity {
  @Column({ type: 'text', comment: '用户ID' })
  user_id: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    comment: '提现金额（元）',
  })
  amount: number;

  @Column({ type: 'text', comment: '提现方式: WECHAT-微信, ALIPAY-支付宝' })
  withdraw_type: string;

  @Column({
    type: 'text',
    comment:
      '提现状态: PENDING-待审核, PROCESSING-处理中, SUCCESS-成功, FAILED-失败',
  })
  status: string;

  @Column({ type: 'text', nullable: true, comment: '收款账号信息（加密）' })
  account_info?: string;

  @Column({ type: 'text', nullable: true, comment: '失败原因' })
  failure_reason?: string;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    comment: '审核时间',
  })
  reviewed_at?: Date;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    comment: '到账时间',
  })
  completed_at?: Date;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展数据' })
  metadata?: Record<string, any>;
}
