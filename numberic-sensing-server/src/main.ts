import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggerConfig } from './config/logger.config';
import * as bodyParser from 'body-parser';

async function bootstrap() {
  const logger = LoggerConfig.createLogger();
  const app = await NestFactory.create(AppModule, { logger });

  // 设置全局路径前缀（小程序端使用）
  app.setGlobalPrefix('api');

  // 全局注册异常过滤器
  app.useGlobalFilters(new HttpExceptionFilter());

  // 全局注册响应拦截器
  app.useGlobalInterceptors(new TransformInterceptor());

  // 全局注册验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // 启用 CORS
  app.enableCors();

  await app.listen(process.env.PORT ?? 3000);
  
  logger.log('\n========================================');
  logger.log('🚀 应用启动成功！');
  logger.log('========================================');
  logger.log(`📡 服务地址: http://localhost:${process.env.PORT ?? 3000}`);
  logger.log(`🔌 API 接口前缀: /api`);
  logger.log(`🛡️  管理后台接口前缀: /admin (待实现)`);
  logger.log(`🔧 运行环境: ${process.env.NODE_ENV || 'development'}`);
  logger.log(
    `📊 数据库: PostgreSQL ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}`,
  );
  logger.log(`📝 日志目录: ${process.env.LOG_DIR || 'logs'}`);
  logger.log('========================================\n');
}
void bootstrap();
