import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BaseRepository } from '@/common/repositories/base.repository';
import { InviteRelationEntity } from '../entities/invite-relation.entity';
import { UserContextService } from '@/common/services/user-context.service';

@Injectable()
export class InviteRelationRepository extends BaseRepository<InviteRelationEntity> {
  constructor(
    private dataSource: DataSource,
    private userCtx: UserContextService,
  ) {
    super(InviteRelationEntity, dataSource.createEntityManager());
    this.setUserContextService(userCtx);
  }

  /**
   * 根据邀请码查找邀请人
   */
  async findInviterByCode(
    inviteCode: string,
  ): Promise<InviteRelationEntity | null> {
    return this.getQuery()
      .where('entity.invite_code = :inviteCode', { inviteCode })
      .getOne();
  }

  /**
   * 根据被邀请人ID查询邀请关系
   */
  async findByInviteeId(
    inviteeId: string,
  ): Promise<InviteRelationEntity | null> {
    return this.getQuery()
      .where('entity.invitee_id = :inviteeId', { inviteeId })
      .getOne();
  }

  /**
   * 查询用户的所有邀请记录
   */
  async findByInviterId(inviterId: string): Promise<InviteRelationEntity[]> {
    return this.getQuery()
      .where('entity.inviter_id = :inviterId', { inviterId })
      .orderBy('entity.created_at', 'DESC')
      .getMany();
  }

  /**
   * 统计邀请人数
   */
  async countByInviterId(inviterId: string): Promise<number> {
    return this.getQuery()
      .where('entity.inviter_id = :inviterId', { inviterId })
      .getCount();
  }

  /**
   * 统计激活用户数（完成首次游戏的用户）
   */
  async countActiveByInviterId(inviterId: string): Promise<number> {
    return this.getQuery()
      .where('entity.inviter_id = :inviterId', { inviterId })
      .andWhere('entity.first_game_rewarded = :rewarded', { rewarded: true })
      .getCount();
  }

  /**
   * 分页查询邀请记录
   */
  async paginateByInviterId(
    inviterId: string,
    page: number,
    pageSize: number,
    status?: 'ACTIVE' | 'INACTIVE',
  ) {
    const query = this.getQuery().where('entity.inviter_id = :inviterId', {
      inviterId,
    });

    if (status === 'ACTIVE') {
      query.andWhere('entity.first_game_rewarded = :rewarded', {
        rewarded: true,
      });
    } else if (status === 'INACTIVE') {
      query.andWhere('entity.first_game_rewarded = :rewarded', {
        rewarded: false,
      });
    }

    // 使用 QueryBuilder 的分页方法
    const skip = (page - 1) * pageSize;
    const [data, total] = await query
      .orderBy('entity.id', 'DESC')
      .skip(skip)
      .take(pageSize)
      .getManyAndCount();

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }
}
