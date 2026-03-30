import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

@Entity('invite_relations')
@Index('idx_invite_relations_inviter_id', ['inviterId'])
@Index('idx_invite_relations_invitee_id', ['inviteeId'], { unique: true })
@Index('idx_invite_relations_created_at', ['created_at'])
export class InviteRelationEntity extends BaseEntity {
  @Column({ type: 'text', name: 'inviter_id', comment: '邀请人ID' })
  inviterId: string;

  @Column({ type: 'text', name: 'invitee_id', comment: '被邀请人ID' })
  inviteeId: string;

  @Column({
    type: 'text',
    name: 'invite_code',
    comment: '使用的邀请码',
  })
  inviteCode: string;

  @Column({
    type: 'boolean',
    name: 'register_rewarded',
    default: false,
    comment: '注册奖励是否已发放',
  })
  registerRewarded: boolean;

  @Column({
    type: 'boolean',
    name: 'first_game_rewarded',
    default: false,
    comment: '首次游戏奖励是否已发放',
  })
  firstGameRewarded: boolean;

  @Column({
    type: 'boolean',
    name: 'first_withdraw_rewarded',
    default: false,
    comment: '首次提现奖励是否已发放',
  })
  firstWithdrawRewarded: boolean;

  @Column({ type: 'jsonb', nullable: true, comment: '额外数据' })
  metadata?: Record<string, any>;
}
