import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('user_lottery_chances')
export class UserLotteryChancesEntity extends BaseEntity {
  @Column({ type: 'text', unique: true, comment: '用户ID' })
  user_id: string;

  @Column({ type: 'integer', default: 3, comment: '当前抽奖机会数量' })
  chances: number;

  @Column({ type: 'integer', default: 0, comment: '累计获得抽奖机会' })
  total_earned: number;

  @Column({ type: 'integer', default: 0, comment: '累计使用抽奖机会' })
  total_used: number;

  @Column({ type: 'integer', default: 0, comment: '今日获得抽奖机会' })
  daily_earned: number;

  @Column({
    type: 'timestamp with time zone',
    nullable: true,
    comment: '最后获得时间',
  })
  last_earned_at?: Date;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展数据' })
  metadata?: Record<string, any>;
}
