import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SystemConfigService } from './services/system-config.service';
import {
  CreateSystemConfigDto,
  UpdateSystemConfigDto,
} from './dto/system-config.dto';
import { AdminGuard } from '@/common/guards/admin.guard';

@Controller('system-config')
@UseGuards(AdminGuard) // 所有接口都需要管理员权限
export class SystemConfigController {
  constructor(private readonly systemConfigService: SystemConfigService) {}

  /**
   * 获取所有配置
   * GET /api/system-config
   */
  @Get()
  async getAllConfigs() {
    return this.systemConfigService.getAllConfigs();
  }

  /**
   * 获取单个配置
   * GET /api/system-config/:key
   */
  @Get(':key')
  async getConfig(@Param('key') key: string) {
    return this.systemConfigService.getConfig(key);
  }

  /**
   * 根据分类获取配置
   * GET /api/system-config/category/:category
   */
  @Get('category/:category')
  async getConfigsByCategory(@Param('category') category: string) {
    return this.systemConfigService.getConfigsByCategory(category);
  }

  /**
   * 创建配置
   * POST /api/system-config
   */
  @Post()
  async createConfig(@Body() dto: CreateSystemConfigDto) {
    return this.systemConfigService.createConfig(dto);
  }

  /**
   * 更新配置
   * PUT /api/system-config/:key
   */
  @Put(':key')
  async updateConfig(
    @Param('key') key: string,
    @Body() dto: UpdateSystemConfigDto,
  ) {
    return this.systemConfigService.updateConfig(key, dto);
  }

  /**
   * 删除配置
   * DELETE /api/system-config/:key
   */
  @Delete(':key')
  async deleteConfig(@Param('key') key: string) {
    return this.systemConfigService.deleteConfig(key);
  }
}
