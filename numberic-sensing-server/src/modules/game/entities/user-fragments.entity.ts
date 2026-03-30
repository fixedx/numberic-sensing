import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('user_fragments')
export class UserFragmentsEntity extends BaseEntity {
  @Column({ type: 'text', unique: true, comment: '用户ID' })
  user_id: string;

  @Column({ type: 'integer', default: 0, comment: '当前碎片数量' })
  fragments: number;

  @Column({ type: 'integer', default: 0, comment: '累计获得碎片' })
  total_earned: number;

  @Column({ type: 'integer', default: 0, comment: '今日获得碎片' })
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
