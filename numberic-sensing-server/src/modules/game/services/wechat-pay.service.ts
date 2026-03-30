import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import Wechatpay from 'wechatpay-node-v3';

@Injectable()
export class WechatPayService {
  private readonly logger = new Logger(WechatPayService.name);
  private pay: any = null;

  constructor() {
    this.logger.log('开始初始化微信支付服务...');

    try {
      // 检查必需的环境变量
      const requiredEnvs = {
        WECHAT_APP_ID: process.env.WECHAT_APP_ID,
        WECHAT_MCH_ID: process.env.WECHAT_MCH_ID,
        WECHAT_MCH_SERIAL_NO: process.env.WECHAT_MCH_SERIAL_NO,
        WECHAT_MCH_API_V3_KEY: process.env.WECHAT_MCH_API_V3_KEY,
      };

      const missingEnvs = Object.entries(requiredEnvs)
        .filter(([_, value]) => !value)
        .map(([key]) => key);

      if (missingEnvs.length > 0) {
        const errorMsg = `缺少必需的环境变量: ${missingEnvs.join(', ')}`;
        this.logger.error(`❌ ${errorMsg}`);
        throw new Error(`微信支付服务配置错误: ${errorMsg}`);
      }

      // 读取商户私钥文件
      const privateKeyPath =
        process.env.WECHAT_MCH_PRIVATE_KEY_PATH || './certs/apiclient_key.pem';
      const privateKeyAbsPath = path.isAbsolute(privateKeyPath)
        ? privateKeyPath
        : path.join(process.cwd(), privateKeyPath);

      if (!fs.existsSync(privateKeyAbsPath)) {
        const errorMsg = `商户私钥文件不存在: ${privateKeyAbsPath}`;
        this.logger.error(`❌ ${errorMsg}`);
        throw new Error(`微信支付服务配置错误: ${errorMsg}`);
      }

      const privateKey = fs.readFileSync(privateKeyAbsPath, 'utf-8');
      this.logger.log(`   ✓ 商户私钥加载成功 (${privateKey.length} 字节)`);

      // 读取商户公钥证书文件
      const publicKeyPath =
        process.env.WECHAT_MCH_CERT_PATH || './certs/apiclient_cert.pem';
      const publicKeyAbsPath = path.isAbsolute(publicKeyPath)
        ? publicKeyPath
        : path.join(process.cwd(), publicKeyPath);

      if (!fs.existsSync(publicKeyAbsPath)) {
        const errorMsg = `商户公钥证书文件不存在: ${publicKeyAbsPath}`;
        this.logger.error(`❌ ${errorMsg}`);
        throw new Error(`微信支付服务配置错误: ${errorMsg}`);
      }

      const publicKey = fs.readFileSync(publicKeyAbsPath, 'utf-8');
      this.logger.log(`   ✓ 商户公钥证书加载成功 (${publicKey.length} 字节)`);

      // 初始化微信支付（使用非空断言，因为已经在前面检查过了）
      this.logger.log(`   创建 Wechatpay 实例...`);
      this.pay = new Wechatpay({
        appid: process.env.WECHAT_APP_ID!,
        mchid: process.env.WECHAT_MCH_ID!,
        serial_no: process.env.WECHAT_MCH_SERIAL_NO!,
        publicKey: Buffer.from(publicKey), // 商户公钥证书
        privateKey: Buffer.from(privateKey), // 商户私钥
        key: process.env.WECHAT_MCH_API_V3_KEY!, // APIv3密钥
      });

      this.logger.log('微信支付服务初始化完成');

      // 检查转账方法是否存在
      if (typeof this.pay.batches_transfer !== 'function') {
        const errorMsg = 'SDK初始化异常：batches_transfer 方法不存在';
        this.logger.error(`❌ ${errorMsg}`);
        throw new Error(`微信支付服务配置错误: ${errorMsg}`);
      }
    } catch (error) {
      this.logger.error('微信支付服务初始化失败', {
        error: error.message,
        stack: error.stack,
      });
      // 提现是核心功能，配置错误时必须抛出异常阻止应用启动
      throw error;
    }
  }

  /**
   * 提现到零钱（新版API - 需要用户确认收款）
   * @param openid 用户的微信openid
   * @param amount 提现金额（元）
   * @param outTradeNo 商户订单号
   * @param description 提现说明
   */
  async transferToBalance(
    openid: string,
    amount: number,
    outTradeNo: string,
    description: string = '游戏奖励提现',
  ): Promise<{
    transfer_bill_no: string;
    create_time: string;
    state: string;
    package_info?: string;
  }> {
    // 记录提现请求
    this.logger.log(
      `💰 提现请求: userId=${openid}, amount=${amount}元`,
    );

    try {
      // 金额转换为分
      const amountInCents = Math.round(amount * 100);

      this.logger.log(
        `🚀 发起提现: openid=${openid}, amount=${amount}元(${amountInCents}分), outTradeNo=${outTradeNo}`,
      );

      // 新版 API：POST /v3/fund-app/mch-transfer/transfer-bills
      // 用户需要在微信页面确认收款
      const url = '/v3/fund-app/mch-transfer/transfer-bills';
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const nonceStr = Math.random().toString(36).substring(2, 15);

      // 获取回调地址（从环境变量拼接）
      const domain = process.env.DOMAIN || 'https://luckyer.fixedx.cn';
      const notifyUrl = `${domain}/api/withdraw/callback/wechat`;

      // 新版 API 参数结构
      const params = {
        appid: process.env.WECHAT_APP_ID!,
        out_bill_no: outTradeNo, // 新版用 out_bill_no
        transfer_scene_id: '1005', // 1005-佣金报酬场景
        openid: openid,
        transfer_amount: amountInCents,
        transfer_remark: description,
        notify_url: notifyUrl, // ⚠️ 关键：回调地址
        // 转账场景报备信息（1005-佣金报酬场景）
        // 参考文档：https://pay.weixin.qq.com/doc/v3/merchant/4012711988
        transfer_scene_report_infos: [
          {
            info_type: '岗位类型',
            info_content: '游戏推广用户',
          },
          {
            info_type: '报酬说明',
            info_content: '游戏通关奖励',
          },
        ],
      };

      // 获取签名
      const signature = this.pay.getSignature(
        'POST',
        nonceStr,
        timestamp,
        url,
        params,
      );
      const authorization = this.pay.getAuthorization(
        nonceStr,
        timestamp,
        signature,
      );


      // 使用云服务器 IP 直接访问 Nginx 代理（绕过 Cloudflare）
      const wechatPayProxy = 'https://111.229.193.112/wechat-pay-server';

      // 使用 superagent 发送请求
      const request = require('superagent');

      let result;
      try {
        result = await request
          .post(`${wechatPayProxy}${url}`)
          .send(params)
          .set({
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'User-Agent': 'Mozilla/5.0 (compatible; luckyer-server/1.0)',
            Authorization: authorization,
            'Wechatpay-Serial': process.env.WECHAT_MCH_SERIAL_NO!,
            'Accept-Encoding': 'identity',
          })
          .disableTLSCerts()
          .retry(0);

        this.logger.log(`提现API调用成功: ${result.status}`);
      } catch (err) {
        this.logger.error(`请求失败: ${err.message}`);
        if (err.response) {
          this.logger.error(
            `HTTP ${err.response.status}: ${JSON.stringify(err.response.body)}`,
          );
        }
        throw err;
      }

      // 新版 API 返回格式
      const responseData = result.body;

      const transferBillNo = responseData.transfer_bill_no || outTradeNo;
      const createTime = responseData.create_time || new Date().toISOString();
      const state = responseData.state || 'UNKNOWN';
      const packageInfo = responseData.package_info;

      this.logger.log(
        `✅ 提现单据创建成功: transfer_bill_no=${transferBillNo}, state=${state}`,
      );
      if (packageInfo) {
        this.logger.log(`   📦 package_info可用于前端调起收款确认页面`);
      }

      return {
        transfer_bill_no: transferBillNo,
        create_time: createTime,
        state: state,
        package_info: packageInfo,
      };
    } catch (error) {
      this.logger.error(`❌ 提现失败: ${error.message}`);

      // 详细记录错误信息
      if (error.response) {
        this.logger.error(`   HTTP状态: ${error.response.status}`);
        this.logger.error(
          `   错误响应: ${JSON.stringify(error.response.body || error.response.text, null, 2)}`,
        );
        this.logger.error(
          `   响应头: ${JSON.stringify(error.response.headers, null, 2)}`,
        );
      }
      if (error.stack) {
        this.logger.error(`   堆栈: ${error.stack}`);
      }

      // 提取更友好的错误信息
      let errorMessage = '提现失败，请稍后重试';

      // 解析微信返回的错误信息
      if (error.response?.body) {
        const wechatError = error.response.body;
        if (wechatError.code) {
          errorMessage = `微信支付错误: ${wechatError.code} - ${wechatError.message || ''}`;
        }
      }

      if (error.message) {
        if (error.message.includes('余额不足')) {
          errorMessage = '商户余额不足，请联系管理员';
        } else if (error.message.includes('证书')) {
          errorMessage = '证书配置错误，请联系管理员';
        } else if (error.message.includes('openid')) {
          errorMessage = '用户信息错误';
        }
      }

      throw new BadRequestException(errorMessage);
    }
  }

  /**
   * 查询批次单状态
   * @param batchId 微信批次单号
   * @param outBatchNo 商户批次单号
   */
  async queryBatch(batchId?: string, outBatchNo?: string) {
    try {
      const params: any = {};
      if (batchId) {
        params.batch_id = batchId;
      }
      if (outBatchNo) {
        params.out_batch_no = outBatchNo;
      }

      const result = await this.pay.v3.batches.queryBatch(params);
      return result.data;
    } catch (error) {
      this.logger.error('查询批次单失败', {
        batchId,
        outBatchNo,
        error: error.message,
        stack: error.stack,
      });
      throw new BadRequestException(`查询失败: ${error.message || '请稍后重试'}`);
    }
  }

  /**
   * 查询明细单状态
   * @param batchId 微信批次单号
   * @param detailId 微信明细单号
   */
  async queryDetail(batchId: string, detailId: string) {
    try {
      const result = await this.pay.v3.batches.queryDetail({
        batch_id: batchId,
        detail_id: detailId,
      });
      return result.data;
    } catch (error) {
      this.logger.error('查询明细单失败', {
        batchId,
        detailId,
        error: error.message,
        stack: error.stack,
      });
      throw new BadRequestException(`查询失败: ${error.message || '请稍后重试'}`);
    }
  }

  /**
   * 验证微信回调签名（手动验证）
   * 官方文档: https://pay.weixin.qq.com/doc/v3/merchant/4012712115
   */
  async verifySignWithSDK(
    signature: string,
    body: string,
    timestamp: string,
    nonce: string,
    serial: string,
  ): Promise<boolean> {
    try {
      this.logger.log('🔐 开始验证签名（手动验证）');

      // 读取微信支付公钥
      const publicKeyPath =
        process.env.WECHAT_PUBLIC_KEY_PATH || './certs/wechat_public_key.pem';
      const absolutePath = path.isAbsolute(publicKeyPath)
        ? publicKeyPath
        : path.join(process.cwd(), publicKeyPath);

      if (!fs.existsSync(absolutePath)) {
        this.logger.error(`❌ 微信支付公钥文件不存在: ${absolutePath}`);
        return false;
      }

      const publicKey = fs.readFileSync(absolutePath, 'utf-8');

      // 构建验签串: timestamp\nnonce\nbody\n
      const message = `${timestamp}\n${nonce}\n${body}\n`;

      // 使用 RSA-SHA256 验证签名
      const verify = crypto.createVerify('RSA-SHA256');
      verify.update(message);
      const isValid = verify.verify(publicKey, signature, 'base64');

      if (!isValid) {
        throw new BadRequestException('签名验证失败');
      }

      this.logger.log('✅ 签名验证通过');
      return true;
    } catch (error) {
      // 包装错误信息后重新抛出，让全局异常过滤器处理
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(`签名验证异常: ${error.message}`);
    }
  }

  /**
   * 解密回调通知内容（按照官方文档手动实现）
   * 官方文档: https://pay.weixin.qq.com/doc/v3/merchant/4012071382
   * 使用 AEAD_AES_256_GCM 算法解密
   * @param ciphertext Base64编码的密文
   * @param nonce 加密使用的随机串（12字节）
   * @param associatedData 附加数据
   */
  decryptNotification(
    ciphertext: string,
    nonce: string,
    associatedData: string,
  ): any {
    try {
      const apiV3Key = process.env.WECHAT_MCH_API_V3_KEY!.trim();

      // Base64解码密文
      const _ciphertext = Buffer.from(ciphertext, 'base64');

      // 分离认证标签（最后16字节）和加密数据
      const authTag = _ciphertext.slice(_ciphertext.length - 16);
      const data = _ciphertext.slice(0, _ciphertext.length - 16);

      // 创建AES-256-GCM解密器
      const decipher = crypto.createDecipheriv('aes-256-gcm', apiV3Key, nonce);
      decipher.setAAD(Buffer.from(associatedData));
      decipher.setAuthTag(authTag);

      // 执行解密
      const decoded = decipher.update(data, undefined, 'utf8');
      const final = decipher.final('utf8');
      const decryptedString = decoded + final;

      // 解析JSON
      return JSON.parse(decryptedString);
    } catch (error) {
      throw new BadRequestException(`解密失败: ${error.message}`);
    }
  }
}
