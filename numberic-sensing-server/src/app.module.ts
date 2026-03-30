import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ClsModule } from 'nestjs-cls';
import { APP_FILTER } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from '@/modules/auth/auth.module';
import { GameModule } from '@/modules/game/game.module';
import { TaskModule } from '@/modules/task/task.module';
import { WelfareModule } from '@/modules/welfare/welfare.module';
import { ShareModule } from '@/modules/share/share.module';
import { SystemConfigModule } from '@/modules/system-config/system-config.module';
import { NotificationModule } from '@/modules/notification/notification.module';
import { AuthMiddleware } from '@/common/middleware/auth.middleware';
import { UserContextService } from '@/common/services/user-context.service';
import { HttpExceptionFilter } from '@/common/filters/http-exception.filter';
import { SmsService } from '@/modules/notification/services/sms.service';

@Module({
  imports: [
    // ClsModule - 用于存储请求上下文
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
      },
    }),
    // 配置模块 - 支持多环境配置
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        `.env.${process.env.NODE_ENV || 'development'}`, // 环境特定配置（高优先级，覆盖通用配置）
        '.env', // 通用配置（低优先级）
      ],
      expandVariables: true, // 支持环境变量引用
    }),
    // 数据库模块 - 使用异步配置确保环境变量已加载
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_PASSWORD', 'postgres'),
        database: configService.get('DB_DATABASE', 'interest_class'),
        synchronize: configService.get('NODE_ENV') !== 'production',
        logging: configService.get('NODE_ENV') !== 'production',
        autoLoadEntities: true,
      }),
    }),
    // JWT 模块
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET || 'your-secret-key',
      signOptions: { expiresIn: '7d' },
    }),
    // 业务模块
    AuthModule,
    GameModule,
    TaskModule,
    WelfareModule,
    ShareModule,
    SystemConfigModule,
    NotificationModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    UserContextService,
    {
      provide: APP_FILTER,
      useFactory: (smsService: SmsService) => new HttpExceptionFilter(smsService),
      inject: [SmsService],
    },
  ],
  exports: [UserContextService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // 配置认证中间件
    // 白名单已在 AuthMiddleware 内部维护
    consumer.apply(AuthMiddleware).forRoutes('*'); // 应用到所有路由
  }
}
