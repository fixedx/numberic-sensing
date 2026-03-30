import { Controller, Get, Param } from '@nestjs/common';
import { SystemConfigService } from './services/system-config.service';

@Controller('public/system-config')
export class PublicSystemConfigController {
  constructor(private readonly systemConfigService: SystemConfigService) {}

  /**
   * 获取公开的系统配置（不需要管理员权限）
   * GET /api/public/system-config/:key
   */
  @Get(':key')
  async getConfig(@Param('key') key: string) {
    return this.systemConfigService.getConfig(key);
  }

  /**
   * 批量获取配置
   * GET /api/public/system-config/batch/:keys
   */
  @Get('batch/:keys')
  async getBatchConfigs(@Param('keys') keys: string) {
    const keyList = keys.split(',');
    const configs: Record<string, any> = {};

    for (const key of keyList) {
      try {
        configs[key] = await this.systemConfigService.getConfig(key);
      } catch (error) {
        configs[key] = null;
      }
    }

    return configs;
  }
}
