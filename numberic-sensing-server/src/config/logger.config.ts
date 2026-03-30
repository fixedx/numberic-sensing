import { LoggerService, Injectable } from '@nestjs/common';
import { WinstonModule, utilities as nestWinstonModuleUtilities } from 'nest-winston';
import * as winston from 'winston';
import * as path from 'path';

@Injectable()
export class LoggerConfig {
  static createLogger(): LoggerService {
    const logDir = process.env.LOG_DIR || 'logs';
    const env = process.env.NODE_ENV || 'development';
    const appName = 'luckyer-server';

    // ELK 友好的 JSON 格式
    const elkFormat = winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
      winston.format.errors({ stack: true }),
      winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp', 'label'] }),
      winston.format.json(),
      winston.format.printf((info: any) => {
        const log: any = {
          '@timestamp': info.timestamp,
          level: info.level.toUpperCase(),
          app: appName,
          env: env,
          message: info.message,
          context: info.context || info.metadata?.context || 'Application',
          ...(info.metadata || {}),
        };

        // 如果有错误堆栈，添加到日志中
        if (info.stack) {
          log.stack = info.stack;
        }

        // 如果有额外的元数据，添加到日志中
        if (info.metadata && Object.keys(info.metadata).length > 0) {
          log.metadata = info.metadata;
        }

        return JSON.stringify(log);
      }),
    );

    return WinstonModule.createLogger({
      transports: [
        // 控制台输出 - 开发环境使用彩色格式，生产环境使用 JSON
        new winston.transports.Console({
          level: env === 'production' ? 'info' : 'debug',
          format: env === 'production'
            ? elkFormat
            : winston.format.combine(
                winston.format.timestamp(),
                winston.format.ms(),
                nestWinstonModuleUtilities.format.nestLike(appName, {
                  colors: true,
                  prettyPrint: true,
                }),
              ),
        }),
        // 错误日志文件 - ELK 友好的 JSON 格式
        new winston.transports.File({
          level: 'error',
          filename: path.join(logDir, 'error.log'),
          format: elkFormat,
          maxsize: 10485760, // 10MB
          maxFiles: 10,
        }),
        // 所有日志文件 - ELK 友好的 JSON 格式
        new winston.transports.File({
          level: 'info',
          filename: path.join(logDir, 'combined.log'),
          format: elkFormat,
          maxsize: 10485760, // 10MB
          maxFiles: 10,
        }),
      ],
    });
  }
}
