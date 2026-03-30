import {
  Controller,
  Post,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Req,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { WithdrawService } from './withdraw.service';
import { WechatPayService } from './services/wechat-pay.service';
import type { Request } from 'express';

/**
 * 微信支付回调 Controller
 * 处理微信支付的异步通知
 */
@Controller('withdraw/callback')
export class WithdrawCallbackController {
  private readonly logger = new Logger(WithdrawCallbackController.name);
  constructor(
    private readonly withdrawService: WithdrawService,
    private readonly wechatPayService: WechatPayService,
  ) {}

  /**
   * 微信支付回调接口（提现结果通知）
   * POST /api/withdraw/callback/wechat
   *
   * 注意：此接口为白名单接口，无需JWT认证，但需要验证微信签名
   * 官方文档: https://pay.weixin.qq.com/doc/v3/merchant/4012712115
   */
  @Post('wechat')
  @HttpCode(HttpStatus.OK)
  async wechatCallback(
    @Headers('wechatpay-signature') signature: string,
    @Headers('wechatpay-timestamp') timestamp: string,
    @Headers('wechatpay-nonce') nonce: string,
    @Headers('wechatpay-serial') serial: string,
    @Body() body: any,
    @Req() req: Request,
  ) {
    // 1. 验证签名
    const rawBody = (req as any).rawBody || JSON.stringify(body);

    const isValid = await this.wechatPayService.verifySignWithSDK(
      signature,
      rawBody,
      timestamp,
      nonce,
      serial,
    );

    if (!isValid) {
      throw new BadRequestException('签名验证失败');
    }

    // 2. 异步处理业务（先返回200再处理）
    setImmediate(async () => {
      try {
        const resource = body.resource;
        if (!resource) {
          return;
        }

        // 解密回调数据（使用 resource.associated_data）
        const decryptedData = this.wechatPayService.decryptNotification(
          resource.ciphertext,
          resource.nonce,
          resource.associated_data,
        );

        // 处理业务逻辑
        await this.withdrawService.handleWechatCallback(decryptedData);
      } catch (error) {
        this.logger.error(`处理微信回调失败: ${error.message}`);
      }
    });

    // 立即返回成功应答
    return;
  }
}
