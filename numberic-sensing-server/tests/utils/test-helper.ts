import axios, { AxiosInstance } from 'axios';
import { sign } from 'jsonwebtoken';

/**
 * 测试工具类
 */
export class TestHelper {
  private baseURL: string;
  private jwtSecret: string;
  private axiosInstance: AxiosInstance;

  constructor(baseURL = 'http://localhost:3000', jwtSecret = 'your-secret-key') {
    this.baseURL = baseURL;
    this.jwtSecret = jwtSecret;
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      validateStatus: () => true, // 不抛出错误，方便测试各种状态码
    });
  }

  /**
   * 生成测试用的 JWT Token
   * @param userId 用户ID
   * @param openid 微信openid
   * @param username 用户名
   * @param roles 角色数组
   */
  generateToken(
    userId: string = 'test_user_001',
    openid: string = 'test_openid_001',
    username: string = '测试用户',
    roles: string[] = ['user'],
  ): string {
    const payload = {
      userId,
      openid,
      username,
      roles,
    };

    return sign(payload, this.jwtSecret, { expiresIn: '7d' });
  }

  /**
   * 获取带token的axios实例
   */
  getAuthorizedClient(token?: string): AxiosInstance {
    const authToken = token || this.generateToken();
    return axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      validateStatus: () => true,
    });
  }

  /**
   * 获取不带token的axios实例
   */
  getClient(): AxiosInstance {
    return this.axiosInstance;
  }

  /**
   * 等待指定时间
   */
  async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 打印测试结果
   */
  printResult(testName: string, passed: boolean, message?: string) {
    const status = passed ? '✅ PASS' : '❌ FAIL';
    const msg = message ? ` - ${message}` : '';
    console.log(`  ${status}: ${testName}${msg}`);
  }

  /**
   * 检查API响应是否成功
   * @param response Axios响应对象
   * @returns 是否成功（HTTP状态码200/201且response.data.code为200）
   */
  isApiSuccess(response: any): boolean {
    const httpSuccess = response.status === 200 || response.status === 201;
    const dataSuccess = response.data?.code === 200;
    return httpSuccess && dataSuccess;
  }

  /**
   * 获取API错误信息
   * @param response Axios响应对象
   * @returns 错误信息字符串
   */
  getApiError(response: any): string {
    if (response.data?.message) {
      return response.data.message;
    }
    return `HTTP ${response.status}: ${response.statusText || '未知错误'}`;
  }

  /**
   * 通用状态码验证（适用于任何HTTP状态码）
   * @param response Axios响应对象
   * @param expectedStatus 期望的HTTP状态码
   * @param expectedMessageKeywords 期望的错误信息关键词（可选）
   */
  validateStatusCode(
    response: any,
    expectedStatus: number,
    expectedMessageKeywords?: string[],
  ): { valid: boolean; reason?: string } {
    // 检查HTTP状态码
    if (response.status !== expectedStatus) {
      return {
        valid: false,
        reason: `HTTP状态码不匹配：期望${expectedStatus}，实际${response.status}`,
      };
    }

    // 检查response.data.code
    if (response.data?.code !== expectedStatus) {
      return {
        valid: false,
        reason: `data.code不匹配：期望${expectedStatus}，实际${response.data?.code}`,
      };
    }

    // 如果提供了关键词，验证错误信息必须包含至少一个关键词
    if (expectedMessageKeywords && expectedMessageKeywords.length > 0) {
      const message = (response.data?.message || '').toLowerCase();
      const hasKeyword = expectedMessageKeywords.some(keyword => 
        message.includes(keyword.toLowerCase())
      );

      if (!hasKeyword) {
        return {
          valid: false,
          reason: `错误信息不包含期望关键词。期望包含: [${expectedMessageKeywords.join(', ')}]，实际: "${response.data?.message}"`,
        };
      }
    }

    return { valid: true };
  }

  /**
   * 获取响应的实际状态码（优先使用response.status，其次data.code）
   */
  getActualStatusCode(response: any): number {
    return response.status || response.data?.code || 0;
  }

  /**
   * 验证错误响应的状态码和错误信息是否匹配
   * @param response Axios响应对象
   * @param expectedStatus 期望的HTTP状态码
   * @param expectedMessagePattern 期望的错误信息模式（正则或关键词）
   * @returns 验证结果
   */
  validateErrorResponse(
    response: any,
    expectedStatus: number,
    expectedMessagePattern?: string | RegExp,
  ): { valid: boolean; reason?: string } {
    // 检查HTTP状态码
    if (response.status !== expectedStatus) {
      return {
        valid: false,
        reason: `HTTP状态码不匹配：期望${expectedStatus}，实际${response.status}`,
      };
    }

    // 检查response.data.code
    if (response.data?.code !== expectedStatus) {
      return {
        valid: false,
        reason: `data.code不匹配：期望${expectedStatus}，实际${response.data?.code}`,
      };
    }

    // 如果提供了错误信息模式，验证错误信息
    if (expectedMessagePattern) {
      const message = response.data?.message || '';
      const isRegex = expectedMessagePattern instanceof RegExp;
      const matches = isRegex
        ? expectedMessagePattern.test(message)
        : message.includes(expectedMessagePattern as string);

      if (!matches) {
        return {
          valid: false,
          reason: `错误信息不匹配：期望包含"${expectedMessagePattern}"，实际"${message}"`,
        };
      }
    }

    return { valid: true };
  }

  /**
   * 验证401错误（必须是认证相关错误）
   * 
   * 用途：确保返回401的场景确实是认证失败（token无效、未登录等）
   *      而不是业务错误被错误地标记为401
   * 
   * ⚠️ 使用前请先确认response.status确实是401！
   */
  validate401Error(response: any): { valid: boolean; reason?: string } {
    const authKeywords = ['未授权', '未登录', '登录', '认证', '令牌', 'token', 'unauthorized', 'unauthenticated'];
    
    if (response.status !== 401 || response.data?.code !== 401) {
      return {
        valid: false,
        reason: `不是401错误：HTTP=${response.status}, code=${response.data?.code}`,
      };
    }

    const message = (response.data?.message || '').toLowerCase();
    const isAuthError = authKeywords.some(keyword => message.includes(keyword.toLowerCase()));

    if (!isAuthError) {
      return {
        valid: false,
        reason: `401错误但信息不是认证相关："${response.data?.message}" (这是bug：业务错误被误标为401)`,
      };
    }

    return { valid: true };
  }

  /**
   * 生成随机字符串
   */
  randomString(length: number = 8): string {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * 生成随机数字
   */
  randomNumber(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * 创建测试用户
   */
  async createTestUser(nickname: string = '测试用户'): Promise<{ token: string; userId: string }> {
    const openid = `test_openid_${Date.now()}_${this.randomString(6)}`;
    const response = await this.axiosInstance.post('/api/auth/wechat-login', {
      code: `mock_code_${Date.now()}`,
      userInfo: {
        nickName: nickname,
        avatarUrl: 'https://example.com/avatar.png',
        gender: 1,
        country: '中国',
        province: '广东',
        city: '深圳',
      },
    });

    if (response.status !== 200) {
      throw new Error(`创建用户失败: ${response.data?.message || '未知错误'}`);
    }

    return {
      token: response.data.data.token,
      userId: response.data.data.userInfo.id,
    };
  }

  /**
   * 模拟时间流逝（天数）
   * 注意：这是模拟方法，实际需要修改数据库记录的时间戳
   */
  async simulateTimePassed(days: number): Promise<void> {
    // 这里只是等待，实际测试时可能需要手动修改数据库
    console.log(`   ⏰ 模拟${days}天后...`);
    await this.sleep(100); // 短暂等待
  }

  /**
   * 延迟执行
   */
  async delay(ms: number): Promise<void> {
    return this.sleep(ms);
  }
}

/**
 * 断言工具
 */
export class Assert {
  static isTrue(condition: boolean, message: string = 'Condition should be true') {
    if (!condition) {
      throw new Error(`Assertion Failed: ${message}`);
    }
  }

  static isFalse(condition: boolean, message: string = 'Condition should be false') {
    if (condition) {
      throw new Error(`Assertion Failed: ${message}`);
    }
  }

  static equal(actual: any, expected: any, message?: string) {
    if (actual !== expected) {
      const msg = message || `Expected ${expected}, but got ${actual}`;
      throw new Error(`Assertion Failed: ${msg}`);
    }
  }

  static notEqual(actual: any, expected: any, message?: string) {
    if (actual === expected) {
      const msg = message || `Expected not equal to ${expected}`;
      throw new Error(`Assertion Failed: ${msg}`);
    }
  }

  static exists(value: any, message: string = 'Value should exist') {
    if (value === null || value === undefined) {
      throw new Error(`Assertion Failed: ${message}`);
    }
  }

  static notExists(value: any, message: string = 'Value should not exist') {
    if (value !== null && value !== undefined) {
      throw new Error(`Assertion Failed: ${message}`);
    }
  }

  static greaterThan(actual: number, expected: number, message?: string) {
    if (actual <= expected) {
      const msg = message || `Expected ${actual} to be greater than ${expected}`;
      throw new Error(`Assertion Failed: ${msg}`);
    }
  }

  static lessThan(actual: number, expected: number, message?: string) {
    if (actual >= expected) {
      const msg = message || `Expected ${actual} to be less than ${expected}`;
      throw new Error(`Assertion Failed: ${msg}`);
    }
  }

  static includes(array: any[], item: any, message?: string) {
    if (!array.includes(item)) {
      const msg = message || `Expected array to include ${item}`;
      throw new Error(`Assertion Failed: ${msg}`);
    }
  }

  static arrayLength(array: any[], length: number, message?: string) {
    if (array.length !== length) {
      const msg = message || `Expected array length to be ${length}, but got ${array.length}`;
      throw new Error(`Assertion Failed: ${msg}`);
    }
  }

  static hasProperty(obj: any, property: string, message?: string) {
    if (!obj.hasOwnProperty(property)) {
      const msg = message || `Expected object to have property ${property}`;
      throw new Error(`Assertion Failed: ${msg}`);
    }
  }
}
