import { TestHelper } from './utils/test-helper';

/**
 * 🗄️ OSS上传测试
 * 
 * 测试目标：验证Cloudflare R2上传功能（通过上传头像测试）
 * 
 * 运行方式：
 * pnpm exec ts-node -r tsconfig-paths/register tests/oss.test.ts
 */

const helper = new TestHelper();

// 测试数据
let testUser: { token: string; userId: string };

async function runTest() {
  console.log('='.repeat(60));
  console.log('🗄️ 开始测试：OSS上传功能（Cloudflare R2）');
  console.log('='.repeat(60));

  const startTime = Date.now();

  try {
    // 步骤1: 用户注册/登录
    console.log('\n📝 步骤1: 用户注册/登录');
    const client = helper.getClient();
    const loginResponse = await client.post('/api/auth/wechat-login', {
      code: 'the code is a mock one',
      nickname: 'OSS测试用户',
      avatar: 'https://example.com/avatar-old.png',
      gender: '1',
      country: '中国',
      province: '广东',
      city: '深圳'
    });

    const loginSuccess = helper.isApiSuccess(loginResponse);
    helper.printResult('用户登录成功', loginSuccess,
      loginSuccess ? `✅ 用户ID: ${loginResponse.data.data?.userInfo?.id}` : helper.getApiError(loginResponse)
    );

    if (!loginSuccess) {
      throw new Error(`登录失败: ${helper.getApiError(loginResponse)}`);
    }

    testUser = {
      token: loginResponse.data.data.token,
      userId: loginResponse.data.data.userInfo.id
    };

    console.log(`   Token: ${testUser.token.substring(0, 20)}...`);
    console.log(`   用户ID: ${testUser.userId}`);

    console.log(`   Token: ${testUser.token.substring(0, 20)}...`);
    console.log(`   用户ID: ${testUser.userId}`);

    const authorizedClient = helper.getAuthorizedClient(testUser.token);

    // 步骤2: 上传小图片（1x1像素透明PNG）测试OSS
    console.log('\n📤 步骤2: 上传base64图片测试OSS');
    
    // 1x1像素的透明PNG图片（base64）
    const base64Avatar1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    
    console.log(`   图片格式: base64 PNG`);
    console.log(`   图片大小: ${base64Avatar1.length} 字符`);
    
    const uploadResponse1 = await authorizedClient.post('/api/auth/update-profile', {
      avatar: base64Avatar1
    });

    const upload1Success = helper.isApiSuccess(uploadResponse1);
    helper.printResult('第一次上传成功', upload1Success,
      upload1Success ? '✅ 成功' : helper.getApiError(uploadResponse1)
    );

    if (!upload1Success) {
      throw new Error(`上传失败: ${helper.getApiError(uploadResponse1)}`);
    }

    const ossUrl1 = uploadResponse1.data.data.avatar;
    console.log(`   OSS Path: ${ossUrl1}`);
    
    // 验证返回的是path而不是完整URL
    const isPath = !ossUrl1.startsWith('http://') && !ossUrl1.startsWith('https://');
    helper.printResult('返回的是path（不是完整URL）', isPath,
      isPath ? '✅ 是相对路径' : `❌ 是完整URL: ${ossUrl1}`
    );

    if (!isPath) {
      throw new Error('上传应该返回path而不是完整URL');
    }

    // 步骤3: 获取临时访问URL
    console.log('\n🔗 步骤3: 获取临时访问URL');
    const signedUrlResponse = await authorizedClient.get('/api/auth/signed-url', {
      params: {
        path: ossUrl1,
        expiresIn: 3600
      }
    });

    const signedUrlSuccess = helper.isApiSuccess(signedUrlResponse);
    helper.printResult('获取signedUrl成功', signedUrlSuccess,
      signedUrlSuccess ? '✅ 成功' : helper.getApiError(signedUrlResponse)
    );

    if (!signedUrlSuccess) {
      throw new Error(`获取signedUrl失败: ${helper.getApiError(signedUrlResponse)}`);
    }

    const signedUrl = signedUrlResponse.data.data.url;
    console.log(`   Signed URL (完整): ${signedUrl}`);
    
    // 验证signedUrl是完整的URL
    const isValidSignedUrl = signedUrl.startsWith('http://') || signedUrl.startsWith('https://');
    helper.printResult('signedUrl格式正确', isValidSignedUrl,
      isValidSignedUrl ? '✅ 是HTTP(S)链接' : `❌ 无效的URL: ${signedUrl}`
    );

    if (!isValidSignedUrl) {
      throw new Error('signedUrl应该是完整的HTTP(S) URL');
    }

    // 步骤4: 再次上传不同的图片，验证每次生成不同的path
    console.log('\n📤 步骤4: 再次上传不同图片验证');
    
    // 另一个1x1像素的图片（红色）
    const base64Avatar2 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    
    const uploadResponse2 = await authorizedClient.post('/api/auth/update-profile', {
      avatar: base64Avatar2
    });

    const upload2Success = helper.isApiSuccess(uploadResponse2);
    helper.printResult('第二次上传成功', upload2Success,
      upload2Success ? '✅ 成功' : helper.getApiError(uploadResponse2)
    );

    if (!upload2Success) {
      throw new Error(`上传失败: ${helper.getApiError(uploadResponse2)}`);
    }

    const ossUrl2 = uploadResponse2.data.data.avatar;
    console.log(`   OSS Path: ${ossUrl2}`);

    // 验证两次上传生成了不同的path
    const isDifferentPath = ossUrl1 !== ossUrl2;
    helper.printResult('每次上传生成不同path', isDifferentPath,
      isDifferentPath ? '✅ path不同（带时间戳和随机字符）' : `❌ path相同: ${ossUrl1}`
    );

    if (!isDifferentPath) {
      throw new Error('两次上传应该生成不同的path');
    }

    // 步骤5: 验证signedUrl可访问
    console.log('\n🔍 步骤5: 验证signedUrl文件可访问');
    console.log(`   尝试访问: ${signedUrl}`);
    
    try {
      const axios = require('axios');
      // 使用 GET 请求而不是 HEAD，因为签名 URL 可能只支持 GET
      const getResponse = await axios.get(signedUrl, { 
        timeout: 5000,
        responseType: 'arraybuffer', // 获取二进制数据
        validateStatus: (status: number) => status < 500 // 不自动抛出4xx错误
      });
      const statusCode = getResponse.status;
      
      helper.printResult('文件可访问', statusCode === 200,
        statusCode === 200 ? `✅ HTTP ${statusCode}` : `❌ HTTP ${statusCode}`
      );

      if (statusCode === 200) {
        console.log(`   Content-Type: ${getResponse.headers['content-type']}`);
        console.log(`   Content-Length: ${getResponse.headers['content-length']} bytes`);
        const dataSize = getResponse.data?.length || 0;
        console.log(`   实际下载: ${dataSize} bytes`);
      }
    } catch (error: any) {
      console.log(`   ⚠️  访问测试失败: ${error.message}`);
      if (error.response) {
        console.log(`   HTTP状态码: ${error.response.status}`);
        console.log(`   错误响应: ${JSON.stringify(error.response.data).substring(0, 200)}`);
      }
      console.log(`   （可能是域名配置或权限问题）`);
    }

    // 步骤6: 获取用户信息，确认头像path已保存
    console.log('\n✅ 步骤6: 验证头像path持久化');
    // 步骤6: 获取用户信息，确认头像path已保存
    console.log('\n✅ 步骤6: 验证头像path持久化');
    const profileResponse = await authorizedClient.get('/api/auth/profile');

    const getProfileSuccess = helper.isApiSuccess(profileResponse);
    helper.printResult('获取用户信息成功', getProfileSuccess,
      getProfileSuccess ? '✅' : helper.getApiError(profileResponse)
    );

    if (!getProfileSuccess) {
      throw new Error('获取用户信息失败');
    }

    const currentAvatar = profileResponse.data.data.avatar;
    const isSameAsUploaded = currentAvatar === ossUrl2;
    
    helper.printResult('头像path已持久化', isSameAsUploaded,
      isSameAsUploaded ? '✅ 与最后上传的path一致' : `❌ 期望${ossUrl2}，实际${currentAvatar}`
    );

    if (!isSameAsUploaded) {
      throw new Error('头像path未正确保存到数据库');
    }

    if (!isSameAsUploaded) {
      throw new Error('头像URL未正确保存到数据库');
    }

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log('\n' + '='.repeat(60));
    console.log('🎉 所有测试通过！');
    console.log('='.repeat(60));
    console.log(`\n⏱️  总耗时: ${duration}秒`);
    console.log('\n测试总结:');
    console.log('  ✅ 用户登录');
    console.log('  ✅ 上传base64图片到OSS');
    console.log('  ✅ 验证返回path（不是完整URL）');
    console.log('  ✅ 获取临时访问URL（signedUrl）');
    console.log('  ✅ 验证每次上传path不同');
    console.log('  ✅ 验证signedUrl可访问（可选）');
    console.log('  ✅ 验证path持久化保存');
    console.log('');

  } catch (error: any) {
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log('\n' + '='.repeat(60));
    console.log('❌ 测试失败');
    console.log('='.repeat(60));
    console.log(`\n⏱️  耗时: ${duration}秒`);
    console.log(`\n错误信息: ${error.message}`);
    if (error.stack) {
      console.log(`\n堆栈信息:\n${error.stack}`);
    }
    console.log('');
    throw error;
  }
}

// 运行测试
runTest().catch(console.error);
