import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { Transactional } from '@/common/decorators/transaction.decorator';
import { SystemConfigRepository } from '../repositories/system-config.repository';
import {
  CreateSystemConfigDto,
  UpdateSystemConfigDto,
} from '../dto/system-config.dto';
import { DataSource } from 'typeorm';

@Injectable()
export class SystemConfigService implements OnModuleInit {
  private readonly logger = new Logger(SystemConfigService.name);
  private initialized = false;

  constructor(
    private readonly systemConfigRepository: SystemConfigRepository,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * 模块初始化时调用（NestJS 生命周期钩子）
   */
  async onModuleInit() {
    if (!this.initialized) {
      this.initialized = true;
      await this.initDefaultConfigs();
    }
  }

  /**
   * 初始化默认配置
   */
  private async initDefaultConfigs() {
    // 签到奖励配置（7天轮回制）
    await this.ensureConfig('sign_in_reward', {
      configName: '签到奖励配置',
      configValue: {
        // 7天为一个轮回，每天的奖励配置
        dailyRewards: [
          { day: 1, fragments: 1, chances: 0 },  // 第1天：1碎片
          { day: 2, fragments: 2, chances: 0 },  // 第2天：2碎片
          { day: 3, fragments: 3, chances: 0 },  // 第3天：3碎片
          { day: 4, fragments: 0, chances: 1 },  // 第4天：1次机会
          { day: 5, fragments: 6, chances: 0 },  // 第5天：6碎片
          { day: 6, fragments: 8, chances: 0 },  // 第6天：8碎片
          { day: 7, fragments: 0, chances: 2 },  // 第7天：2次机会
        ],
      },
      category: 'reward',
      description: '每日签到奖励配置，7天为一个轮回周期',
    });

      // 分享奖励配置
      await this.ensureConfig('share_reward', {
        configName: '分享奖励配置',
        configValue: {
          friendRegister: {
            inviterChances: 5,  // 邀请人获得5次机会
          },
        },
        category: 'reward',
        description: '邀请好友注册奖励配置：好友注册后邀请人获得5次游戏机会',
      });

      // 首次登录奖励配置
      await this.ensureConfig('first_login_reward', {
        configName: '首次登录奖励配置',
        configValue: {
          chances: 5,  // 新用户首次登录获得5次机会
        },
        category: 'reward',
        description: '新用户首次登录时获得的游戏机会奖励',
      });

      // 广告奖励配置
      await this.ensureConfig('ad_reward', {
        configName: '广告奖励配置',
        configValue: {
          fragmentsPerAd: 3,  // 每次观看获得3个碎片
          chancesPerAd: 1,    // 每次观看获得1次机会
        },
        category: 'reward',
        description: '观看广告获得的碎片和机会配置',
      });

      // 提现配置
      await this.ensureConfig('withdraw_config', {
        configName: '提现配置',
        configValue: {
          minAmount: 10,
          maxAmount: 100,
          dailyLimit: 3,
          dailyAmountLimit: 100,
          feeRate: 0,
        },
        category: 'withdraw',
        description: '用户提现相关配置',
      });

      // 碎片兑换配置
      await this.ensureConfig('fragment_exchange', {
        configName: '碎片兑换配置',
        configValue: {
          toChances: {
            fragmentCost: 20,
            chances: 1,
          },
        },
        category: 'exchange',
        description: '碎片兑换游戏机会的配置',
      });

      // 游戏机会获取配置
      await this.ensureConfig('chance_acquisition', {
        configName: '游戏机会获取配置',
        configValue: {
          primaryMethod: 'share', // share（分享获取）或 ad（看广告获取）
        },
        category: 'game',
        description: '控制游戏机会不足时的获取方式：share=分享获取，ad=看广告获取',
      });

      // 审核模式配置
      await this.ensureConfig('review_mode', {
        configName: '审核模式配置',
        configValue: {
          enabled: true, // 是否启用审核模式
          description: '开启后显示完整功能，关闭后显示简化版审核页面',
        },
        category: 'system',
        description: '用于微信审核的模式开关，开启后显示完整功能',
      });

      this.logger.log('默认系统配置初始化完成');
  }

  /**
   * 确保配置存在，不存在则创建
   */
  private async ensureConfig(
    key: string,
    config: Partial<CreateSystemConfigDto>,
  ) {
    const existing = await this.systemConfigRepository.findByKey(key);
    if (!existing) {
      await this.systemConfigRepository.save({
        configKey: key,
        ...config,
      });
      this.logger.log(`创建默认配置: ${key}`);
    }
  }

  /**
   * 获取配置（实时从数据库获取）
   */
  async getConfig<T = any>(configKey: string): Promise<T> {
    const config = await this.systemConfigRepository.findByKey(configKey);
    if (!config) {
      throw new NotFoundException(`配置不存在: ${configKey}`);
    }

    return config.configValue as T;
  }

  /**
   * 获取所有配置
   */
  async getAllConfigs() {
    return this.systemConfigRepository.findAllActive();
  }

  /**
   * 根据分类获取配置
   */
  async getConfigsByCategory(category: string) {
    return this.systemConfigRepository.findByCategory(category);
  }

  /**
   * 创建配置
   */
  @Transactional()
  async createConfig(dto: CreateSystemConfigDto) {
    const config = this.systemConfigRepository.create(dto);
    const saved = await this.systemConfigRepository.save(config);

    this.logger.log(`创建配置: ${dto.configKey}`);
    return saved;
  }

  /**
   * 更新配置
   */
  @Transactional()
  async updateConfig(configKey: string, dto: UpdateSystemConfigDto) {
    const config = await this.systemConfigRepository.findByKey(configKey);
    if (!config) {
      throw new NotFoundException(`配置不存在: ${configKey}`);
    }

    Object.assign(config, dto);
    const saved = await this.systemConfigRepository.save(config);

    this.logger.log(`更新配置: ${configKey}`);
    return saved;
  }

  /**
   * 删除配置
   */
  @Transactional()
  async deleteConfig(configKey: string) {
    const config = await this.systemConfigRepository.findByKey(configKey);
    if (!config) {
      throw new NotFoundException(`配置不存在: ${configKey}`);
    }

    await this.systemConfigRepository.softRemoveById(config.id);

    this.logger.log(`删除配置: ${configKey}`);
    return { success: true };
  }

}
