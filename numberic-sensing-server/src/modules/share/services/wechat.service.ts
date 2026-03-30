import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class WechatService {
  private readonly logger = new Logger(WechatService.name);
  private readonly appId = process.env.WECHAT_APP_ID || '';
  private readonly appSecret = process.env.WECHAT_APP_SECRET || '';
  private accessToken: string | null = null;
  private tokenExpireTime: number = 0;

  /**
   * 获取微信 access_token
   */
  async getAccessToken(): Promise<string> {
    // 如果token未过期，直接返回
    if (this.accessToken && Date.now() < this.tokenExpireTime) {
      return this.accessToken;
    }

    try {
      const response = await axios.get(
        `https://api.weixin.qq.com/cgi-bin/token`,
        {
          params: {
            grant_type: 'client_credential',
            appid: this.appId,
            secret: this.appSecret,
          },
        },
      );

      if (response.data.access_token) {
        this.accessToken = response.data.access_token;
        // 提前5分钟过期
        this.tokenExpireTime =
          Date.now() + (response.data.expires_in - 300) * 1000;
        this.logger.log('获取微信 access_token 成功');
        return this.accessToken!;
      } else {
        throw new Error(
          `获取 access_token 失败: ${JSON.stringify(response.data)}`,
        );
      }
    } catch (error) {
      this.logger.error('获取微信 access_token 失败', error);
      throw error;
    }
  }

  /**
   * 生成无限量小程序码
   * @param scene 场景值（邀请码）
   * @param page 小程序页面路径（可选）
   */
  async getUnlimitedWxacode(scene: string, page?: string): Promise<Buffer> {
    const accessToken = await this.getAccessToken();

    try {
      this.logger.log(
        `准备生成小程序码: scene=${scene}, page=${page || '默认首页'}`,
      );

      const requestData: any = {
        scene, // 邀请码作为场景值
        width: 280, // 小程序码宽度
        auto_color: false, // 不使用默认颜色
        line_color: { r: 82, g: 196, b: 26 }, // 绿色主题
        is_hyaline: true, // 透明背景
      };

      // 如果指定了页面路径才添加，否则跳转到首页
      if (page) {
        requestData.page = page;
      }

      const response = await axios.post(
        `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${accessToken}`,
        requestData,
        {
          responseType: 'arraybuffer',
        },
      );

      const buffer = Buffer.from(response.data);

      // 检查是否是错误信息（尝试解析为JSON）
      const text = buffer.toString('utf-8');

      // 如果内容以 { 开头，很可能是JSON错误信息
      if (text.startsWith('{')) {
        try {
          const jsonData = JSON.parse(text);
          if (jsonData.errcode) {
            this.logger.error('微信API返回错误:', jsonData);
            throw new Error(
              `微信小程序码生成失败[${jsonData.errcode}]: ${jsonData.errmsg}`,
            );
          }
        } catch (parseError) {
          // 如果解析失败，继续当作图片处理
          if (
            parseError.message &&
            parseError.message.includes('微信小程序码生成失败')
          ) {
            throw parseError; // 重新抛出我们自己的错误
          }
        }
      }

      this.logger.log(
        `生成小程序码成功: scene=${scene}, buffer大小=${buffer.length}`,
      );
      return buffer;
    } catch (error) {
      this.logger.error('生成小程序码失败', error);
      throw new Error(`生成小程序码失败: ${error.message}`);
    }
  }
}
