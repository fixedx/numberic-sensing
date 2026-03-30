import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ClsService } from 'nestjs-cls';
import { UserContext } from '@/common/interfaces/user-context.interface';

/**
 * 鉴权白名单配置
 * 这些路径不需要进行JWT token验证
 * 注意：这里的路径不包含全局前缀 /api，因为中间件在全局前缀之后执行
 */
const AUTH_WHITELIST = [
  '/api/auth/wechat-login',
  '/api/auth/register',
  '/api/auth/admin-login',
  '/api/auth/institution-login', // 机构登录接口
  '/api/enums', // 枚举查询接口
  '/api/enums/init', // 枚举初始化接口
  '/api/withdraw/callback/wechat', // 微信支付回调接口
  '/api/game/config/calculate', // 计算猜测次数配置（未登录可用）
];

/**
 * 公开配置接口前缀（支持任意配置key）
 * 例：/api/public/system-config/review_mode
 * 例：/api/public/system-config/chance_acquisition
 */
const PUBLIC_CONFIG_PREFIX = '/api/public/system-config/';

/**
 * JWT Token Payload 接口
 */
interface JwtPayload {
  userId?: string;
  sub?: string;
  id?: string;
  username?: string;
  roles?: string[];
  iat?: number;
  exp?: number;
  nbf?: number;
  [key: string]: unknown;
}

// 扩展 Request 类型以包含 user 属性
declare module 'express' {
  interface Request {
    user?: {
      userId?: string;
      sub?: string;
      id?: string;
      username?: string;
      roles?: string[];
      [key: string]: unknown;
    };
  }
}

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(
    private jwtService: JwtService,
    private clsService: ClsService<UserContext>,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    try {
      // 检查是否在白名单中（精确匹配）
      const requestPath = req.baseUrl;
      const isWhitelisted = AUTH_WHITELIST.some((path) => path === requestPath);
      
      if (isWhitelisted) {
        return next();
      }

      // 检查是否是公开配置接口（前缀匹配）
      if (requestPath.startsWith(PUBLIC_CONFIG_PREFIX)) {
        return next();
      }

      // 从请求头中获取 token
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        throw new UnauthorizedException('未提供认证令牌');
      }

      // 验证 Bearer token 格式
      const [bearer, token] = authHeader.split(' ');

      if (bearer !== 'Bearer' || !token) {
        throw new UnauthorizedException('认证令牌格式错误');
      }

      // 验证并解析 token
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: process.env.JWT_SECRET || 'your-secret-key',
      });

      // 将解析出的用户信息挂载到 request 对象上
      req.user = payload;

      // 将用户信息存储到 CLS 上下文中
      this.clsService.set(
        'userId',
        payload.userId || payload.sub || payload.id,
      );
      this.clsService.set('username', payload.username);
      this.clsService.set('roles', payload.roles);

      // 可以存储整个 payload
      Object.keys(payload).forEach((key) => {
        if (!['iat', 'exp', 'nbf'].includes(key)) {
          const value = payload[key];
          this.clsService.set(key, value);
        }
      });

      next();
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'TokenExpiredError') {
          throw new UnauthorizedException('认证令牌已过期');
        }
        if (error.name === 'JsonWebTokenError') {
          throw new UnauthorizedException('无效的认证令牌');
        }
      }
      throw error;
    }
  }
}
