import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('share_records')
@Index('idx_share_records_user_id', ['userId'])
@Index('idx_share_records_share_type', ['shareType'])
@Index('idx_share_records_created_at', ['created_at'])
export class ShareRecordEntity extends BaseEntity {
  @Column({ type: 'text', name: 'user_id', comment: '分享者ID' })
  userId: string;

  @Column({
    type: 'text',
    name: 'share_type',
    comment: '分享类型：FRIEND(好友)、GROUP(群聊)、POSTER(海报/朋友圈)',
  })
  shareType: string;

  @Column({
    type: 'integer',
    name: 'click_count',
    default: 0,
    comment: '点击次数',
  })
  clickCount: number;

  @Column({
    type: 'integer',
    name: 'register_count',
    default: 0,
    comment: '注册转化数',
  })
  registerCount: number;

  @Column({ type: 'jsonb', nullable: true, comment: '额外数据' })
  metadata?: Record<string, any>;
}
