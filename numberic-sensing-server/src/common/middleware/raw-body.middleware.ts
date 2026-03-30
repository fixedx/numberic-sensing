import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as bodyParser from 'body-parser';

/**
 * 原始请求体中间件
 * 用于微信支付回调签名验证
 * 保存原始 JSON 字符串到 req.rawBody，同时解析为 req.body
 */
@Injectable()
export class RawBodyMiddleware implements NestMiddleware {
  use(req: Request & { rawBody?: string }, res: Response, next: NextFunction) {
    bodyParser.json({
      verify: (verifyReq: any, verifyRes, buf) => {
        verifyReq.rawBody = buf.toString('utf8');
      },
    })(req, res, next);
  }
}
