import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserContextService } from '@/common/services/user-context.service';
import { Transactional } from '@/common/decorators/transaction.decorator';
import { ShareRecordRepository } from '../repositories/share-record.repository';
import { InviteRelationRepository } from '../repositories/invite-relation.repository';
import { WechatService } from './wechat.service';
import { UserEntity } from '@/modules/auth/entities/user.entity';
import {
  RecordShareDto,
  HandleInviteDto,
  FirstGameCallbackDto,
  GetMyInvitesDto,
  GetLeaderboardDto,
} from '../dto/share.dto';
import { SystemConfigService } from '@/modules/system-config/services/system-config.service';
import { UserLotteryChancesRepository } from '@/modules/game/repositories/user-lottery-chances.repository';
import { UserFragmentsRepository } from '@/modules/game/repositories/user-fragments.repository';

@Injectable()
export class ShareService {
  private readonly logger = new Logger(ShareService.name);

  constructor(
    private readonly userContextService: UserContextService,
    private readonly shareRecordRepository: ShareRecordRepository,
    private readonly inviteRelationRepository: InviteRelationRepository,
    private readonly wechatService: WechatService,
    private readonly dataSource: DataSource,
    private readonly systemConfigService: SystemConfigService,
    private readonly userLotteryChancesRepository: UserLotteryChancesRepository,
    private readonly userFragmentsRepository: UserFragmentsRepository,
  ) {}

  /**
   * 生成随机6位分享码
   */
  private generateShareCode(): string {
    const chars = 'ABCDEFGHJKMNPQRSTWXYZabcdefghjkmnpqrstwxyz23456789'; // 排除容易混淆的字符
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * 为用户生成唯一分享码
   */
  @Transactional()
  async ensureShareCode(userId: string): Promise<string> {
    const userRepo = this.dataSource.getRepository(UserEntity);
    const user = await userRepo.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 如果已有分享码，直接返回
    if (user.shareCode) {
      return user.shareCode;
    }

    // 生成唯一分享码
    let shareCode: string;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      shareCode = this.generateShareCode();
      const existing = await userRepo.findOne({ where: { shareCode } });
      if (!existing) break;
      attempts++;
    } while (attempts < maxAttempts);

    if (attempts >= maxAttempts) {
      throw new Error('生成分享码失败，请重试');
    }

    // 保存分享码
    user.shareCode = shareCode;
    await userRepo.save(user);

    this.logger.log(`为用户 ${userId} 生成分享码: ${shareCode}`);
    return shareCode;
  }

  /**
   * 获取我的分享码和统计信息
   */
  async getMyShareCode() {
    const userId = this.userContextService.getCurrentUserId();
    const shareCode = await this.ensureShareCode(userId);

    const userRepo = this.dataSource.getRepository(UserEntity);
    const user = await userRepo.findOne({ where: { id: userId } });

    // 统计今日邀请数
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayInvites = await this.inviteRelationRepository
      .getQuery()
      .where('entity.inviter_id = :userId', { userId })
      .andWhere('entity.created_at >= :todayStart', { todayStart })
      .getCount();

    if (!user) {
      throw new Error('用户不存在');
    }

    return {
      shareCode,
      inviteCount: user.inviteCount || 0,
      inviteActiveCount: user.inviteActiveCount || 0,
      todayInviteCount: todayInvites,
      totalRewards: {
        lotteryChances: user.inviteRewardChances || 0,
        fragments: user.inviteRewardFragments || 0,
      },
      shareUrl: `pages/login/index?inviteCode=${shareCode}`,
    };
  }

  /**
   * 生成分享海报
   */
  async generatePoster() {
    const userId = this.userContextService.getCurrentUserId();
    const shareCode = await this.ensureShareCode(userId);

    try {
      this.logger.log(`开始生成海报: userId=${userId}, shareCode=${shareCode}`);

      // 生成微信小程序码（不指定页面，使用默认首页）
      const wxacodeBuffer =
        await this.wechatService.getUnlimitedWxacode(shareCode);
      this.logger.log(`小程序码生成完成，大小: ${wxacodeBuffer.length} bytes`);

      // TODO: 这里应该使用 canvas 合成海报图片
      // 简化版：直接返回小程序码的base64
      const wxacodeBase64 = wxacodeBuffer.toString('base64');
      const wxacodeUrl = `data:image/png;base64,${wxacodeBase64}`;

      this.logger.log(`Base64转换完成，长度: ${wxacodeBase64.length}`);

      const userRepo = this.dataSource.getRepository(UserEntity);
      const user = await userRepo.findOne({ where: { id: userId } });

      if (!user) {
        throw new Error('用户不存在');
      }

      const result = {
        posterUrl: wxacodeUrl, // 临时：直接返回小程序码
        wxacodeUrl,
        userStats: {
          inviteCount: user.inviteCount || 0,
        },
      };

      this.logger.log('海报生成成功');
      return result;
    } catch (error) {
      this.logger.error('生成海报失败', error);
      throw new BadRequestException(`生成海报失败: ${error.message}`);
    }
  }

  /**
   * 记录分享行为
   */
  @Transactional()
  async recordShare(dto: RecordShareDto) {
    const userId = this.userContextService.getCurrentUserId();

    const record = this.shareRecordRepository.create({
      userId,
      shareType: dto.shareType,
      clickCount: 0,
      registerCount: 0,
    });

    await this.shareRecordRepository.save(record);
    this.logger.log(`用户 ${userId} 执行了 ${dto.shareType} 分享`);

    return { success: true };
  }

  /**
   * 处理邀请注册（新用户使用邀请码注册时调用）
   */
  @Transactional()
  async handleInvite(dto: HandleInviteDto) {
    const { inviteCode, inviteeId } = dto;

    // 查找邀请人
    const userRepo = this.dataSource.getRepository(UserEntity);
    const inviter = await userRepo.findOne({
      where: { shareCode: inviteCode },
    });

    if (!inviter) {
      this.logger.warn(`邀请码 ${inviteCode} 不存在`);
      return { success: false, message: '邀请码不存在' };
    }

    // 检查是否已存在邀请关系
    const existing =
      await this.inviteRelationRepository.findByInviteeId(inviteeId);
    if (existing) {
      this.logger.warn(`用户 ${inviteeId} 已经有邀请关系`);
      return { success: false, message: '已经有邀请关系' };
    }

    // 创建邀请关系
    const relation = this.inviteRelationRepository.create({
      inviterId: inviter.id,
      inviteeId,
      inviteCode,
      registerRewarded: false,
      firstGameRewarded: false,
      firstWithdrawRewarded: false,
    });

    await this.inviteRelationRepository.save(relation);

    // 更新邀请人统计（使用系统配置）
    const shareRewardConfig =
      await this.systemConfigService.getConfig<any>('share_reward');
    const inviterChances =
      shareRewardConfig?.friendRegister?.inviterChances || 2;
    const inviterFragments =
      shareRewardConfig?.friendRegister?.inviterFragments || 5;

    // 更新邀请人统计字段
    inviter.inviteCount = (inviter.inviteCount || 0) + 1;
    inviter.inviteRewardChances =
      (inviter.inviteRewardChances || 0) + inviterChances;
    inviter.inviteRewardFragments =
      (inviter.inviteRewardFragments || 0) + inviterFragments;
    await userRepo.save(inviter);

    // ⚠️ 关键修复：实际增加邀请人的抽奖机会和碎片
    await this.userLotteryChancesRepository.increaseChances(
      inviter.id,
      inviterChances,
    );
    await this.userFragmentsRepository.increaseFragments(
      inviter.id,
      inviterFragments,
    );

    this.logger.log(
      `[邀请奖励] 邀请人 ${inviter.id} 获得: ${inviterChances}次机会 + ${inviterFragments}个碎片`,
    );

    // 更新被邀请人的invitedBy字段
    const invitee = await userRepo.findOne({ where: { id: inviteeId } });
    if (invitee) {
      invitee.invitedBy = inviter.id;
      await userRepo.save(invitee);
    }

    // 标记注册奖励已发放
    relation.registerRewarded = true;
    await this.inviteRelationRepository.save(relation);

    this.logger.log(
      `邀请关系建立成功: ${inviter.id} -> ${inviteeId}, 奖励已发放`,
    );

    return {
      success: true,
      rewards: {
        lotteryChances: inviterChances,
        fragments: inviterFragments,
      },
    };
  }

  /**
   * 首次游戏回调（被邀请人首次完成游戏时调用）
   */
  @Transactional()
  async handleFirstGameReward(dto: FirstGameCallbackDto) {
    const { userId } = dto;

    // 查找邀请关系
    const relation =
      await this.inviteRelationRepository.findByInviteeId(userId);
    if (!relation) {
      return { success: false, message: '无邀请关系' };
    }

    // 如果已发放，不重复发放
    if (relation.firstGameRewarded) {
      return { success: false, message: '奖励已发放' };
    }

    // 使用系统配置
    const shareRewardConfig =
      await this.systemConfigService.getConfig<any>('share_reward');
    const firstGameChances = shareRewardConfig?.firstGame?.inviterChances || 2;

    const userRepo = this.dataSource.getRepository(UserEntity);
    const inviter = await userRepo.findOne({
      where: { id: relation.inviterId },
    });

    if (inviter) {
      // 更新统计字段
      inviter.inviteRewardChances =
        (inviter.inviteRewardChances || 0) + firstGameChances;
      inviter.inviteActiveCount = (inviter.inviteActiveCount || 0) + 1;
      await userRepo.save(inviter);

      // ⚠️ 关键修复：实际增加邀请人的抽奖机会
      await this.userLotteryChancesRepository.increaseChances(
        inviter.id,
        firstGameChances,
      );

      this.logger.log(
        `[首次游戏奖励] 邀请人 ${inviter.id} 获得: ${firstGameChances}次机会`,
      );
    }

    // 标记首次游戏奖励已发放
    relation.firstGameRewarded = true;
    await this.inviteRelationRepository.save(relation);

    this.logger.log(
      `用户 ${userId} 首次游戏，邀请人 ${relation.inviterId} 获得奖励`,
    );

    return {
      success: true,
      inviterId: relation.inviterId,
      rewards: {
        lotteryChances: firstGameChances,
      },
    };
  }

  /**
   * 首次提现回调（被邀请人首次提现时调用）
   */
  @Transactional()
  async handleFirstWithdrawReward(userId: string) {
    const relation =
      await this.inviteRelationRepository.findByInviteeId(userId);
    if (!relation || relation.firstWithdrawRewarded) {
      return { success: false };
    }

    // 使用系统配置
    const shareRewardConfig =
      await this.systemConfigService.getConfig<any>('share_reward');
    const firstWithdrawFragments =
      shareRewardConfig?.firstWithdraw?.inviterFragments || 50;

    const userRepo = this.dataSource.getRepository(UserEntity);
    const inviter = await userRepo.findOne({
      where: { id: relation.inviterId },
    });

    if (inviter) {
      // 更新统计字段
      inviter.inviteRewardFragments =
        (inviter.inviteRewardFragments || 0) + firstWithdrawFragments;
      await userRepo.save(inviter);

      // ⚠️ 关键修复：实际增加邀请人的碎片
      await this.userFragmentsRepository.increaseFragments(
        inviter.id,
        firstWithdrawFragments,
      );

      this.logger.log(
        `[首次提现奖励] 邀请人 ${inviter.id} 获得: ${firstWithdrawFragments}个碎片`,
      );
    }

    relation.firstWithdrawRewarded = true;
    await this.inviteRelationRepository.save(relation);

    this.logger.log(
      `用户 ${userId} 首次提现，邀请人 ${relation.inviterId} 获得碎片奖励`,
    );

    return { 
      success: true, 
      rewards: { 
        fragments: firstWithdrawFragments 
      } 
    };
  }

  /**
   * 查询我的邀请列表
   */
  async getMyInvites(dto: GetMyInvitesDto) {
    const userId = this.userContextService.getCurrentUserId();
    const page = dto.page || 1;
    const pageSize = dto.pageSize || 20;

    // 将 status 转换为正确的类型
    let statusFilter: 'ACTIVE' | 'INACTIVE' | undefined;
    if (dto.status === 'ACTIVE') {
      statusFilter = 'ACTIVE';
    } else if (dto.status === 'INACTIVE') {
      statusFilter = 'INACTIVE';
    }

    const result = await this.inviteRelationRepository.paginateByInviterId(
      userId,
      page,
      pageSize,
      statusFilter,
    );

    // 获取被邀请人信息
    const userRepo = this.dataSource.getRepository(UserEntity);
    const dataWithUserInfo = await Promise.all(
      result.data.map(async (relation) => {
        const invitee = await userRepo.findOne({
          where: { id: relation.inviteeId },
        });

        return {
          id: relation.id,
          inviteeId: relation.inviteeId,
          nickname: invitee?.nickname || '新用户',
          avatarUrl: invitee?.avatar,
          createdAt: relation.created_at,
          registerRewarded: relation.registerRewarded,
          firstGameRewarded: relation.firstGameRewarded,
          firstWithdrawRewarded: relation.firstWithdrawRewarded,
        };
      }),
    );

    // 统计总奖励
    const userRepo2 = this.dataSource.getRepository(UserEntity);
    const user = await userRepo2.findOne({ where: { id: userId } });

    if (!user) {
      throw new Error('用户不存在');
    }

    // 返回标准分页格式
    return {
      list: dataWithUserInfo,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      totalRewards: {
        lotteryChances: user.inviteRewardChances || 0,
        fragments: user.inviteRewardFragments || 0,
      },
    };
  }

  /**
   * 获取邀请排行榜
   */
  async getLeaderboard(dto: GetLeaderboardDto) {
    const { period, limit = 100 } = dto;
    const userId = this.userContextService.getCurrentUserIdOrNull();

    const userRepo = this.dataSource.getRepository(UserEntity);

    // 计算时间范围
    const startDate = new Date();
    if (period === 'WEEK') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'MONTH') {
      startDate.setMonth(startDate.getMonth() - 1);
    }

    // 查询排行榜（简化版：根据总邀请数排序）
    // TODO: 应该根据时间段内的邀请数排序
    const leaderboard = await userRepo
      .createQueryBuilder('user')
      .where('user.inviteCount > 0')
      .orderBy('user.inviteCount', 'DESC')
      .limit(limit)
      .getMany();

    const list = leaderboard.map((user, index) => ({
      rank: index + 1,
      userId: user.id,
      nickname: user.nickname,
      avatarUrl: user.avatar,
      inviteCount: user.inviteCount,
    }));

    // 查找当前用户排名
    let myRank = 0;
    let myInviteCount = 0;

    if (userId) {
      const myIndex = list.findIndex((item) => item.userId === userId);
      if (myIndex >= 0) {
        myRank = myIndex + 1;
        myInviteCount = list[myIndex].inviteCount;
      } else {
        const myUser = await userRepo.findOne({ where: { id: userId } });
        myInviteCount = myUser?.inviteCount || 0;
      }
    }

    return {
      list,
      myRank,
      myInviteCount,
    };
  }
}
