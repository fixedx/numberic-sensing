import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { WechatLoginDto, LoginResponseDto } from './dto/wechat-login.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserContextService } from '@/common/services/user-context.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userContextService: UserContextService,
  ) {}

  /**
   * 微信小程序登录
   */
  @Post('wechat-login')
  async wechatLogin(
    @Body() wechatLoginDto: WechatLoginDto,
  ): Promise<LoginResponseDto> {
    if (!wechatLoginDto || !wechatLoginDto.code) {
      throw new Error('登录参数错误：缺少 code 字段');
    }

    return await this.authService.wechatLogin(wechatLoginDto);
  }

  /**
   * 管理员登录
   */
  @Post('admin-login')
  async adminLogin(@Body() adminLoginDto: AdminLoginDto) {
    return await this.authService.adminLogin(adminLoginDto);
  }

  /**
   * 获取当前用户信息
   */
  @Get('profile')
  async getUserInfo() {
    const userId = this.userContextService.getCurrentUserId();
    return await this.authService.getUserInfo(userId);
  }

  /**
   * 更新用户信息
   */
  @Post('update-profile')
  async updateProfile(@Body() updateProfileDto: UpdateProfileDto) {
    const userId = this.userContextService.getCurrentUserId();
    return await this.authService.updateProfile(userId, updateProfileDto);
  }

  /**
   * 获取资源的临时访问URL
   */
  @Get('signed-url')
  async getSignedUrl(
    @Query('path') path: string,
    @Query('expiresIn') expiresIn?: string,
  ) {
    if (!path) {
      throw new BadRequestException('path参数不能为空');
    }
    const url = await this.authService.getSignedUrl(
      path,
      expiresIn ? parseInt(expiresIn) : 3600,
    );
    return { url };
  }
}
