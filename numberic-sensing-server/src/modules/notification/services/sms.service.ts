import { Injectable, Logger } from '@nestjs/common';
import * as tencentcloud from 'tencentcloud-sdk-nodejs';

const smsClient = tencentcloud.sms.v20210111.Client;

export interface SendSmsParams {
  phoneNumbers: string[]; // 手机号列表（带国际区号，如：+8613800138000）
  templateId: string; // 模板ID
  templateParams: string[]; // 模板参数
  sign?: string; // 签名（可选，使用默认签名）
}

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private client: any;
  private readonly appId: string;
  private readonly sign: string;
  private readonly enabled: boolean;

  constructor() {
    // 从环境变量读取配置
    const secretId = process.env.TENCENT_SMS_SECRET_ID;
    const secretKey = process.env.TENCENT_SMS_SECRET_KEY;
    this.appId = process.env.TENCENT_SMS_APP_ID || '';
    this.sign = process.env.TENCENT_SMS_SIGN || ''; // 短信签名
    this.enabled = process.env.TENCENT_SMS_ENABLED === 'true';

    if (!this.enabled) {
      this.logger.warn('⚠️  腾讯云短信服务未启用（TENCENT_SMS_ENABLED != true）');
      return;
    }

    if (!secretId || !secretKey || !this.appId || !this.sign) {
      this.logger.error(
        '❌ 腾讯云短信服务配置不完整，缺少必需的环境变量',
      );
      this.logger.error('   必需的环境变量：');
      this.logger.error('   - TENCENT_SMS_SECRET_ID');
      this.logger.error('   - TENCENT_SMS_SECRET_KEY');
      this.logger.error('   - TENCENT_SMS_APP_ID');
      this.logger.error('   - TENCENT_SMS_SIGN');
      throw new Error('腾讯云短信服务配置不完整');
    }

    try {
      // 初始化腾讯云客户端
      this.client = new smsClient({
        credential: {
          secretId,
          secretKey,
        },
        region: 'ap-guangzhou', // 地域参数
        profile: {
          signMethod: 'HmacSHA256',
          httpProfile: {
            reqMethod: 'POST',
            reqTimeout: 30,
            endpoint: 'sms.tencentcloudapi.com',
          },
        },
      });

      this.logger.log('✅ 腾讯云短信服务初始化成功');
    } catch (error) {
      this.logger.error('腾讯云短信服务初始化失败', {
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  /**
   * 发送短信
   * @param params 发送参数
   */
  async sendSms(params: SendSmsParams): Promise<void> {
    if (!this.enabled) {
      this.logger.log(
        `[模拟发送短信] 手机号: ${params.phoneNumbers.join(', ')}, 模板: ${params.templateId}`,
      );
      return;
    }

    try {
      const requestParams = {
        SmsSdkAppId: this.appId,
        SignName: params.sign || this.sign,
        TemplateId: params.templateId,
        TemplateParamSet: params.templateParams,
        PhoneNumberSet: params.phoneNumbers,
      };

      this.logger.log('发送短信请求', {
        phoneNumbers: params.phoneNumbers,
        templateId: params.templateId,
      });

      const response = await this.client.SendSms(requestParams);

      // 检查发送结果
      const sendStatusSet = response.SendStatusSet || [];
      const failedPhones: string[] = [];

      for (const status of sendStatusSet) {
        if (status.Code !== 'Ok') {
          failedPhones.push(status.PhoneNumber);
          this.logger.error('短信发送失败', {
            phone: status.PhoneNumber,
            code: status.Code,
            message: status.Message,
          });
        }
      }

      if (failedPhones.length > 0) {
        throw new Error(`部分手机号发送失败: ${failedPhones.join(', ')}`);
      }

      this.logger.log('短信发送成功', {
        phoneNumbers: params.phoneNumbers,
        requestId: response.RequestId,
      });
    } catch (error) {
      throw new Error(`短信发送失败: ${error.message}`);
    }
  }

  /**
   * 发送错误通知短信
   * @param adminPhone 管理员手机号
   * @param errorInfo 错误信息
   */
  async sendErrorNotification(
    adminPhone: string,
    errorInfo: {
      time: string;
      path: string;
      message: string;
    },
  ): Promise<void> {
    // 确保手机号带国际区号
    const phone = adminPhone.startsWith('+') ? adminPhone : `+86${adminPhone}`;

    await this.sendSms({
      phoneNumbers: [phone],
      templateId: process.env.TENCENT_SMS_ERROR_TEMPLATE_ID || '',
      templateParams: [
        errorInfo.time,
        errorInfo.path,
        errorInfo.message.substring(0, 50), // 限制长度
      ],
    });
  }

  /**
   * 发送验证码短信
   * @param phone 手机号
   * @param code 验证码
   */
  async sendVerificationCode(phone: string, code: string): Promise<void> {
    const phoneNumber = phone.startsWith('+') ? phone : `+86${phone}`;

    await this.sendSms({
      phoneNumbers: [phoneNumber],
      templateId: process.env.TENCENT_SMS_CODE_TEMPLATE_ID || '',
      templateParams: [code, '5'], // 验证码，有效期（分钟）
    });
  }
}
