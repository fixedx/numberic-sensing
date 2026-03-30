import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('game_records')
export class GameRecordEntity extends BaseEntity {
  @Column({ type: 'text', comment: '游戏ID' })
  game_id: string;

  @Column({ type: 'integer', comment: '第几次猜测' })
  attempt_number: number;

  @Column({ type: 'integer', comment: '猜测的数字' })
  guessed_number: number;

  @Column({
    type: 'text',
    comment: '提示结果: CORRECT-正确, TOO_HIGH-太大, TOO_LOW-太小',
  })
  hint: string;

  @Column({
    type: 'timestamp with time zone',
    default: () => 'CURRENT_TIMESTAMP',
    comment: '猜测时间',
  })
  guessed_at: Date;

  @Column({ type: 'jsonb', nullable: true, comment: '扩展数据' })
  metadata?: Record<string, any>;
}
