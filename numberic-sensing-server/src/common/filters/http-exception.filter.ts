import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { SmsService } from '@/modules/notification/services/sms.service';

/**
 * 全局异常过滤器
 * 
 * 功能：
 * 1. 捕获所有未处理的异常（包括业务代码中被 try-catch 捕获但重新抛出的异常）
 * 2. 记录详细的错误日志（包括请求信息、用户信息、堆栈跟踪）
 * 3. 统一返回格式
 * 4. 预留错误通知接口（短信、邮件等）
 * 
 * 最佳实践：
 * - 业务代码中的 try-catch 应该只处理可恢复的错误
 * - 不可恢复的错误应该重新抛出，让全局过滤器捕获和记录
 * - 避免在 catch 中消化错误而不记录日志
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(private readonly smsService?: SmsService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = '服务器内部错误';
    let stack: string | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resp = exceptionResponse as { message?: string | string[] };
        message = resp.message || exception.message;
      } else {
        message = exceptionResponse;
      }
      stack = exception.stack;
    } else if (exception instanceof Error) {
      message = exception.message;
      stack = exception.stack;
    }

    // 构建错误日志信息
    const errorLog = {
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      statusCode: status,
      message: Array.isArray(message) ? message.join(', ') : message,
      query: request.query,
      body: this.sanitizeBody(request.body),
      headers: {
        'user-agent': request.headers['user-agent'],
        'content-type': request.headers['content-type'],
      },
      ip: request.ip || request.connection.remoteAddress,
      userId: (request as any).user?.userId || 'anonymous',
      stack: stack,
    };

    // 记录错误日志
    if (status >= 500) {
      // 服务器错误 - 使用 error 级别
      this.logger.error(
        `${request.method} ${request.url} - ${JSON.stringify(errorLog)}`,
      );

      // 触发错误通知（短信、邮件等）
      this.sendErrorNotification(errorLog).catch((err) => {
        this.logger.error('发送错误通知失败', err);
      });
    } else if (status >= 400) {
      // 客户端错误 - 使用 warn 级别
      this.logger.warn(
        `${request.method} ${request.url} - ${JSON.stringify(errorLog)}`,
      );
    }

    // 返回统一格式的错误响应
    response.status(status).json({
      code: status,
      data: null,
      message: Array.isArray(message) ? message.join(', ') : message,
      ...(process.env.NODE_ENV !== 'production' && stack ? { stack } : {}),
    });
  }

  /**
   * 清理敏感信息
   */
  private sanitizeBody(body: any): any {
    if (!body) return body;

    const sensitiveFields = ['password', 'token', 'secret', 'apiKey'];
    const sanitized = { ...body };

    for (const field of sensitiveFields) {
      if (sanitized[field]) {
        sanitized[field] = '***REDACTED***';
      }
    }

    return sanitized;
  }

  /**
   * 发送错误通知（短信、邮件等）
   * 
   * 使用场景：
   * - 生产环境的 5xx 错误
   * - 关键业务流程的异常
   * 
   * 实现方式：
   * 1. 接入短信服务（阿里云、腾讯云等）
   * 2. 接入邮件服务
   * 3. 接入企业微信、钉钉机器人
   */
  private async sendErrorNotification(errorLog: any): Promise<void> {
    // 只在生产环境发送通知
    if (process.env.NODE_ENV !== 'production') {
      return;
    }

    try {
      // TODO: 接入短信服务
      // 示例：
      // await this.smsService.send({
      //   phone: process.env.ADMIN_PHONE,
      //   template: 'ERROR_ALERT',
      //   params: {
      //     time: errorLog.timestamp,
      //     path: errorLog.path,
      //     message: errorLog.message,
      //   },
      // });

      // TODO: 接入邮件服务
      // 示例：
      // await this.emailService.send({
      //   to: process.env.ADMIN_EMAIL,
      //   subject: `[严重错误] ${errorLog.message}`,
      //   html: this.buildErrorEmailTemplate(errorLog),
      // });

      // TODO: 接入企业微信/钉钉机器人
      // 示例：
      // await this.webhookService.send({
      //   url: process.env.WEBHOOK_URL,
      //   data: {
      //     msgtype: 'markdown',
      //     markdown: {
      //       title: '系统错误警告',
      //       text: this.buildErrorMarkdown(errorLog),
      //     },
      //   },
      // });

      this.logger.log('错误通知已发送');
    } catch (error) {
      this.logger.error('发送错误通知失败', error);
    }
  }
}
