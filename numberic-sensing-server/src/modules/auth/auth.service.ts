import { Injectable, UnauthorizedException, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import axios from 'axios';
import { Transactional } from '@/common/decorators/transaction.decorator';
import { UserRepository } from './repositories/user.repository';
import { WechatLoginDto, LoginResponseDto } from './dto/wechat-login.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserEntity } from './entities/user.entity';
import { get_oss_client } from '@/utils/oss/get-client';
import { UserLotteryChancesRepository } from '@/modules/game/repositories/user-lottery-chances.repository';
import { SystemConfigService } from '@/modules/system-config/services/system-config.service';
import { ShareService } from '@/modules/share/services/share.service';

/**
 * 微信登录响应接口
 */
interface WechatCodeToSessionResponse {
  openid: string;
  session_key: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

@Injectable()
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private static firstLoginCounter = 0; // 调试用计数器
  
  constructor(
    private userRepository: UserRepository,
    private jwtService: JwtService,
    private dataSource: DataSource,
    private configService: ConfigService,
    private userLotteryChancesRepository: UserLotteryChancesRepository,
    private systemConfigService: SystemConfigService,
    private shareService: ShareService,
  ) {}

  /**
   * 微信小程序登录
   * @param wechatLoginDto 登录参数
   * @returns 登录结果（token 和用户信息）
   */
  @Transactional()
  async wechatLogin(wechatLoginDto: WechatLoginDto): Promise<LoginResponseDto> {
    if (!wechatLoginDto) {
      throw new UnauthorizedException('登录参数不能为空');
    }

    const { code, nickname, avatar, gender, country, province, city } =
      wechatLoginDto;

    if (!code) {
      throw new UnauthorizedException('微信授权码 code 不能为空');
    }

    // 1. 调用微信接口获取 openid 和 session_key
    const wechatData = await this.getWechatOpenid(code);

    if (!wechatData.openid) {
      throw new UnauthorizedException('微信登录失败，请重试');
    }

    // 2. 查找或创建用户
    let user = await this.userRepository.findByOpenid(wechatData.openid);
    let isFirstLogin = false;

    if (!user) {
      // 首次登录，创建新用户
      isFirstLogin = true;
      
      // 生成唯一的6位分享码
      let shareCode: string = '';
      let isUnique = false;
      while (!isUnique) {
        shareCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        const existing = await this.userRepository.findOne({ where: { shareCode } });
        if (!existing) isUnique = true;
      }
      
      user = this.userRepository.create({
        openid: wechatData.openid,
        unionid: wechatData.unionid,
        sessionKey: wechatData.session_key,
        nickname: nickname || '微信用户',
        avatar,
        gender,
        country,
        province,
        city,
        shareCode,
        lastLoginAt: new Date(),
      });
      const savedUser = await this.userRepository.save(user);
      user = savedUser;

      // 发放首次登录奖励
      try {
        AuthService.firstLoginCounter++;
        console.log(`\n========== 首次登录奖励发放 START (第 ${AuthService.firstLoginCounter} 次调用) ==========`);
        console.log(`[首次登录] 用户ID: ${user.id}`);
        console.log(`[首次登录] 时间: ${new Date().toISOString()}`);
        
        const firstLoginConfig =
          await this.systemConfigService.getConfig('first_login_reward');
        
        console.log(`[首次登录] 获取到的配置:`, JSON.stringify(firstLoginConfig));
        
        const rewardChances = firstLoginConfig?.chances || 5;
        console.log(`[首次登录] 准备发放机会数: ${rewardChances}`);
        
        await this.userLotteryChancesRepository.increaseChances(
          user.id,
          rewardChances,
        );
        
        console.log(`[首次登录] 奖励发放成功！`);
        console.log(`========== 首次登录奖励发放 END ==========\n`);
      } catch (error) {
        // 奖励发放失败不影响登录流程
        console.error('[首次登录] 奖励发放失败:', error);
      }
      
      console.log(wechatLoginDto)

      // 处理邀请关系（如果有分享码）
      if (wechatLoginDto.shareCode) {
        try {
          console.log(`[邀请处理] 被邀请人ID: ${user.id}, 邀请码: ${wechatLoginDto.shareCode}`);
          await this.shareService.handleInvite({
            inviteCode: wechatLoginDto.shareCode,
            inviteeId: user.id, // 传递被邀请人ID
          });
          console.log(`[邀请处理] 邀请关系建立成功`);
        } catch (error) {
          console.error('[邀请处理] 建立邀请关系失败:', error);
        }
      }
    } else {
      // 更新用户信息
      await this.userRepository.update(user.id, {
        sessionKey: wechatData.session_key,
        unionid: wechatData.unionid,
        nickname: nickname || user.nickname,
        avatar: avatar || user.avatar,
        gender: gender || user.gender,
        country: country || user.country,
        province: province || user.province,
        city: city || user.city,
        lastLoginAt: new Date(),
      });

      // 重新查询获取最新数据
      const updatedUser = await this.userRepository.findOneById(user.id);
      if (!updatedUser) {
        throw new UnauthorizedException('用户信息更新失败');
      }
      user = updatedUser;
    }

    // 3. 生成 JWT token
    const token = this.generateToken(user);

    // 4. 返回登录结果（普通用户，非管理员）
    return {
      token,
      userInfo: {
        id: user.id,
        openid: user.openid,
        nickname: user.nickname,
        avatar: user.avatar,
        shareCode: user.shareCode,
        isAdmin: false,
      },
    };
  }

  /**
   * 调用微信接口获取 openid
   */
  private async getWechatOpenid(
    code: string,
  ): Promise<WechatCodeToSessionResponse> {
    const appId = process.env.WECHAT_APP_ID;
    const appSecret = process.env.WECHAT_APP_SECRET;

    if (!appId || !appSecret) {
      throw new Error('微信小程序配置缺失，请检查环境变量');
    }

    // 开发环境：兼容微信开发者工具的模拟数据
    if (
      process.env.NODE_ENV === 'development' &&
      code === 'the code is a mock one'
    ) {
      return {
        openid: 'mock_openid_' + Date.now(),
        session_key: 'mock_session_key',
      };
    }

    const url = 'https://api.weixin.qq.com/sns/jscode2session';

    try {
      const response = await axios.get<WechatCodeToSessionResponse>(url, {
        params: {
          appid: appId,
          secret: appSecret,
          js_code: code,
          grant_type: 'authorization_code',
        },
      });

      const data = response.data;

      if (data.errcode) {
        throw new UnauthorizedException(
          `微信登录失败: ${data.errmsg || '未知错误'}`,
        );
      }

      return data;
    } catch (err: unknown) {
      // 如果是我们自己抛出的异常，直接抛出
      if (err instanceof UnauthorizedException) {
        throw err;
      }

      // 其他情况统一返回服务异常
      throw new UnauthorizedException('微信服务异常，请稍后重试');
    }
  }

  /**
   * 生成 JWT token
   */
  private generateToken(user: UserEntity, roles: string[] = ['user']): string {
    const payload = {
      userId: user.id,
      openid: user.openid,
      username: user.nickname,
      roles,
    };

    return this.jwtService.sign(payload);
  }

  /**
   * 生成管理员 JWT token
   */
  private generateAdminToken(username: string): string {
    const payload = {
      userId: 'admin',
      username,
      roles: ['admin'],
    };

    return this.jwtService.sign(payload);
  }

  /**
   * 获取用户信息
   */
  async getUserInfo(userId: string): Promise<UserEntity> {
    const user = await this.userRepository.findOneById(userId);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }
    return user;
  }

  /**
   * 管理员登录
   */
  async adminLogin(adminLoginDto: AdminLoginDto) {
    const { username, password } = adminLoginDto;

    // 从环境变量获取管理员账号密码
    const adminUsername = this.configService.get<string>('ADMIN_USERNAME');
    const adminPassword = this.configService.get<string>('ADMIN_PASSWORD');

    if (!adminUsername || !adminPassword) {
      throw new UnauthorizedException('管理员账号未配置');
    }

    console.log(adminPassword)

    // 验证用户名和密码
    if (username !== adminUsername || password !== adminPassword) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    // 生成管理员 token
    const token = this.generateAdminToken(username);

    return {
      token,
      userInfo: {
        username,
        isAdmin: true,
      },
    };
  }

  /**
   * 更新用户信息
   */
  @Transactional()
  async updateProfile(
    userId: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<UserEntity> {
    const user = await this.userRepository.findOneById(userId);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }

    // 更新字段
    if (updateProfileDto.nickname !== undefined) {
      user.nickname = updateProfileDto.nickname;
    }

    // 如果有头像，上传到 OSS
    if (updateProfileDto.avatar !== undefined && updateProfileDto.avatar) {
      try {
        // 检查是否是 base64 格式的图片
        if (updateProfileDto.avatar.startsWith('data:image')) {
          const oss = get_oss_client();

          // 将 base64 转换为 Buffer
          const matches = updateProfileDto.avatar.match(
            /^data:image\/(\w+);base64,(.+)$/,
          );
          if (!matches) {
            throw new Error('Invalid base64 image format');
          }

          const contentType = `image/${matches[1]}`;
          const buffer = Buffer.from(matches[2], 'base64');

          // 生成文件路径
          const timestamp = Date.now();
          const randomStr = Math.random().toString(36).substring(2, 15);
          const ext = contentType.split('/')[1] || 'jpg';
          const filePath = `avatars/${userId}/${timestamp}_${randomStr}.${ext}`;

          // 上传到 OSS
          const result = await oss.upload({
            filePath,
            fileContent: buffer,
            contentType,
            isPublic: true,
          });

          // 只保存path，不保存完整URL
          user.avatar = result.path;
        } else {
          // 如果已经是 URL，直接使用
          user.avatar = updateProfileDto.avatar;
        }
      } catch (error) {
        this.logger.error('上传头像失败:', error);
        throw new BadRequestException(
          `上传头像失败: ${error.message || '请检查图片格式'}`,
        );
      }
    }

    // 保存更新
    const updatedUser = await this.userRepository.save(user);
    return updatedUser;
  }

  /**
   * 获取资源的临时访问URL
   */
  async getSignedUrl(
    filePath: string,
    expiresIn: number = 3600,
  ): Promise<string> {
    if(filePath.startsWith('http://') || filePath.startsWith('https://')) {
      // 已经是完整URL，直接返回
      return filePath;
    }
    const oss = get_oss_client();
    return oss.getSignedUrl({
      filePath,
      expiresIn,
    });
  }
}
