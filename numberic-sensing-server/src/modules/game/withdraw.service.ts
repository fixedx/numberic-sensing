import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserContextService } from '@/common/services/user-context.service';
import { Transactional } from '@/common/decorators/transaction.decorator';
import { UserBalanceRepository } from './repositories/user-balance.repository';
import { WithdrawRecordRepository } from './repositories/withdraw-record.repository';
import { CreateWithdrawDto } from './dto/create-withdraw.dto';
import { WechatPayService } from './services/wechat-pay.service';
import { UserRepository } from '@/modules/auth/repositories/user.repository';
import { SystemConfigService } from '@/modules/system-config/services/system-config.service';

@Injectable()
export class WithdrawService {
  private readonly logger = new Logger(WithdrawService.name);

  constructor(
    private dataSource: DataSource,
    private userContextService: UserContextService,
    private userBalanceRepository: UserBalanceRepository,
    private withdrawRecordRepository: WithdrawRecordRepository,
    private wechatPayService: WechatPayService,
    private userRepository: UserRepository,
    private systemConfigService: SystemConfigService,
  ) {}

  /**
   * 申请提现（去掉审核流程，直接调用微信提现）
   */
  @Transactional()
  async createWithdraw(dto: CreateWithdrawDto): Promise<{
    withdrawId: string;
    message: string;
    packageInfo?: string; // 新版API返回，用于调起微信收款页面
  }> {
    const userId = this.userContextService.getCurrentUserId();

    // 从系统配置获取提现限制
    const withdrawConfig =
      await this.systemConfigService.getConfig<any>('withdraw_config');
    const MIN_WITHDRAW = withdrawConfig?.minAmount || 10;
    const MAX_WITHDRAW = withdrawConfig?.maxAmount || 100;
    const MAX_DAILY_WITHDRAW = withdrawConfig?.dailyAmountLimit || 100;

    // 验证金额范围
    if (dto.amount < MIN_WITHDRAW || dto.amount > MAX_WITHDRAW) {
      throw new BadRequestException(
        `提现金额必须在 ${MIN_WITHDRAW}-${MAX_WITHDRAW} 元之间`,
      );
    }

    // 查询用户余额
    const balance = await this.userBalanceRepository.findOrCreate(userId);
    if (Number(balance.balance) < dto.amount) {
      throw new BadRequestException('余额不足');
    }

    // 检查今日提现额度
    const todayWithdraw =
      await this.withdrawRecordRepository.getTodayWithdrawAmount(userId);
    if (todayWithdraw + dto.amount > MAX_DAILY_WITHDRAW) {
      throw new BadRequestException(
        `今日提现额度不足，剩余 ${MAX_DAILY_WITHDRAW - todayWithdraw} 元`,
      );
    }

    // 创建提现记录（状态为 PROCESSING）
    const record = this.withdrawRecordRepository.create({
      user_id: userId,
      amount: dto.amount,
      withdraw_type: dto.withdrawType,
      status: 'PROCESSING', // 直接进入处理中状态，不需要审核
    });

    const saved = await this.withdrawRecordRepository.save(record);

    // 如果是微信提现，立即调用微信支付接口
    if (dto.withdrawType === 'WECHAT') {
      try {
        // 获取用户openid
        const user = await this.userRepository.findOne({
          where: { id: userId },
        });
        if (!user || !user.openid) {
          throw new BadRequestException('用户信息不完整，无法提现');
        }

        // 冻结余额
        await this.userBalanceRepository.freezeBalance(userId, dto.amount);

        // 调用微信提现接口（新版API）
        const result = await this.wechatPayService.transferToBalance(
          user.openid,
          dto.amount,
          saved.id, // 使用提现记录ID作为商户订单号
          '游戏奖励提现',
        );

        // 新版API返回状态和package_info
        // state: WAIT_USER_CONFIRM - 等待用户确认收款
        // state: SUCCESS - 转账成功
        // state: FAIL - 转账失败

        if (
          result.state === 'WAIT_USER_CONFIRM' ||
          result.state === 'ACCEPTED' ||
          result.state === 'PROCESSING'
        ) {
          // 等待用户确认或处理中，保持PROCESSING状态
          saved.status = 'PROCESSING';
          saved.metadata = {
            transfer_bill_no: result.transfer_bill_no,
            create_time: result.create_time,
            state: result.state,
            package_info: result.package_info, // 前端需要这个来调起收款页面
          };
          await this.withdrawRecordRepository.save(saved);

          this.logger.log(
            `提现单据已创建: userId=${userId}, amount=${dto.amount}, state=${result.state}`,
          );

          return {
            withdrawId: saved.id,
            message: '提现单据已创建，请在微信中确认收款',
            packageInfo: result.package_info, // 返回给前端用于调起收款页面
          };
        } else if (result.state === 'SUCCESS') {
          // 直接成功（免密场景）
          saved.status = 'SUCCESS';
          saved.completed_at = new Date();
          saved.metadata = {
            transfer_bill_no: result.transfer_bill_no,
            create_time: result.create_time,
            state: result.state,
          };
          await this.withdrawRecordRepository.save(saved);

          // 扣除余额（解冻并扣除）
          await this.userBalanceRepository.unfreezeAndDeduct(
            userId,
            dto.amount,
          );

          this.logger.log(
            `提现成功: userId=${userId}, amount=${dto.amount}`,
          );

          return {
            withdrawId: saved.id,
            message: '提现成功，资金已到账',
          };
        } else {
          // 失败状态
          throw new Error(`转账失败: ${result.state}`);
        }
      } catch (error) {
        // 提现失败，更新记录状态
        saved.status = 'FAILED';
        saved.failure_reason = error.message || '提现失败';
        await this.withdrawRecordRepository.save(saved);

        // 如果已经冻结余额，需要解冻
        await this.userBalanceRepository.unfreezeBalance(userId, dto.amount).catch(() => {
          // 忽略解冻失败，避免覆盖原始错误
        });

        this.logger.error(
          `提现失败: userId=${userId}, error=${error.message}`,
        );
        throw new BadRequestException(error.message || '提现失败，请稍后重试');
      }
    } else {
      // 支付宝提现暂未实现
      throw new BadRequestException('暂不支持支付宝提现');
    }
  }

  /**
   * 查询提现记录
   */
  async getWithdrawRecords(page: number = 1, pageSize: number = 20) {
    const userId = this.userContextService.getCurrentUserId();

    const result = await this.withdrawRecordRepository.findUserWithdraws(
      userId,
      page,
      pageSize,
    );

    return {
      data: result.data.map((record) => ({
        withdrawId: record.id,
        amount: Number(record.amount),
        withdrawType: record.withdraw_type,
        status: record.status,
        failureReason: record.failure_reason,
        createdAt: record.created_at,
        completedAt: record.completed_at,
        metadata: record.metadata, // 包含 package_info 等信息
      })),
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    };
  }

  /**
   * 查询今日已提现金额
   */
  async getTodayWithdrawAmount() {
    const userId = this.userContextService.getCurrentUserId();
    return this.withdrawRecordRepository.getTodayWithdrawAmount(userId);
  }

  /**
   * 处理微信回调通知
   * @param notifyData 解密后的回调数据
   */
  @Transactional()
  async handleWechatCallback(notifyData: any): Promise<void> {
    const outBillNo = notifyData.out_bill_no; // 商户订单号（即提现记录ID）
    const state = notifyData.state; // 转账状态
    const transferBillNo = notifyData.transfer_bill_no; // 微信转账单号

    this.logger.log(
      `收到微信回调: outBillNo=${outBillNo}, state=${state}`,
    );

    // 查找提现记录
    const record = await this.withdrawRecordRepository.findOne({
      where: { id: outBillNo },
    });

    if (!record) {
      this.logger.error(`提现记录不存在: ${outBillNo}`);
      throw new BadRequestException('提现记录不存在');
    }

    // 如果已经处理过，直接返回
    if (record.status === 'SUCCESS' || record.status === 'FAILED') {
      return;
    }

    // 根据微信返回的状态更新记录
    if (state === 'SUCCESS') {
      // 转账成功
      record.status = 'SUCCESS';
      record.completed_at = new Date();
      record.metadata = {
        ...record.metadata,
        transfer_bill_no: transferBillNo,
        state: state,
        success_time: notifyData.success_time,
      };
      await this.withdrawRecordRepository.save(record);

      // 扣除余额（从冻结余额中扣除）
      const userId = record.user_id;
      const amount = Number(record.amount);
      await this.userBalanceRepository.unfreezeAndDeduct(userId, amount);

      this.logger.log(
        `提现成功: userId=${userId}, amount=${amount}, withdrawId=${outBillNo}`,
      );
    } else if (state === 'FAIL') {
      // 转账失败
      record.status = 'FAILED';
      record.failure_reason = notifyData.fail_reason || '转账失败';
      record.metadata = {
        ...record.metadata,
        transfer_bill_no: transferBillNo,
        state: state,
        fail_reason: notifyData.fail_reason,
      };
      await this.withdrawRecordRepository.save(record);

      // 解冻余额
      const userId = record.user_id;
      const amount = Number(record.amount);
      await this.userBalanceRepository.unfreezeBalance(userId, amount);

      this.logger.log(
        `提现失败: userId=${userId}, amount=${amount}, withdrawId=${outBillNo}, reason=${notifyData.fail_reason}`,
      );
    } else {
      // 其他状态（PROCESSING, WAIT_USER_CONFIRM等），仅更新metadata
      record.metadata = {
        ...record.metadata,
        transfer_bill_no: transferBillNo,
        state: state,
      };
      await this.withdrawRecordRepository.save(record);

    }
  }
}
