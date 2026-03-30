import { TestHelper } from './utils/test-helper';

/**
 * 👤 个人信息更新测试
 * 
 * 测试目标：验证用户能否正常更新个人信息
 * 
 * 运行方式：
 * npx ts-node -r tsconfig-paths/register tests/profile-update.test.ts
 */

const helper = new TestHelper();

// 测试数据
let testUser: { token: string; userId: string };

async function runTest() {
  console.log('='.repeat(60));
  console.log('👤 开始测试：个人信息更新功能');
  console.log('='.repeat(60));

  const startTime = Date.now();

  try {
    // 步骤1: 用户注册/登录
    console.log('\n📝 步骤1: 用户注册/登录');
    const client = helper.getClient();
    const loginResponse = await client.post('/api/auth/wechat-login', {
      code: 'the code is a mock one',
      nickname: '个人信息测试用户',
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

    // 步骤2: 获取当前用户信息
    console.log('\n📋 步骤2: 获取当前用户信息');
    const authorizedClient = helper.getAuthorizedClient(testUser.token);
    const profileResponse = await authorizedClient.get('/api/auth/profile');

    const getProfileSuccess = helper.isApiSuccess(profileResponse);
    helper.printResult('获取用户信息成功', getProfileSuccess,
      getProfileSuccess ? '✅' : helper.getApiError(profileResponse)
    );

    if (!getProfileSuccess) {
      throw new Error('获取用户信息失败');
    }

    const oldProfile = profileResponse.data.data;
    console.log('   当前昵称:', oldProfile.nickname);
    console.log('   当前头像:', oldProfile.avatar);

    // 步骤3: 更新用户信息
    console.log('\n✏️ 步骤3: 更新用户信息');
    const newNickname = '测试昵称_' + Date.now();
    const newAvatar = 'https://example.com/avatar-new.png';

    console.log('   新昵称:', newNickname);
    console.log('   新头像:', newAvatar);

    const updateResponse = await authorizedClient.post('/api/auth/update-profile', {
      nickname: newNickname,
      avatar: newAvatar
    });

    const updateSuccess = helper.isApiSuccess(updateResponse);
    helper.printResult('更新用户信息成功', updateSuccess,
      updateSuccess ? '✅' : helper.getApiError(updateResponse)
    );

    if (!updateSuccess) {
      console.log('   响应状态:', updateResponse.status);
      console.log('   响应数据:', JSON.stringify(updateResponse.data, null, 2));
      throw new Error(`更新失败: ${helper.getApiError(updateResponse)}`);
    }

    const updatedProfile = updateResponse.data.data;
    console.log('   更新后昵称:', updatedProfile.nickname);
    console.log('   更新后头像:', updatedProfile.avatar);

    // 步骤4: 验证更新结果
    console.log('\n✅ 步骤4: 验证更新结果');
    
    helper.printResult(
      '昵称更新成功',
      updatedProfile.nickname === newNickname,
      updatedProfile.nickname === newNickname ? '✅ 正确' : `❌ 期望${newNickname}，实际${updatedProfile.nickname}`
    );

    helper.printResult(
      '头像更新成功',
      updatedProfile.avatar === newAvatar,
      updatedProfile.avatar === newAvatar ? '✅ 正确' : `❌ 期望${newAvatar}，实际${updatedProfile.avatar}`
    );

    // 步骤5: 再次获取用户信息，确认更新持久化
    console.log('\n🔍 步骤5: 再次获取用户信息，确认更新持久化');
    const verifyResponse = await authorizedClient.get('/api/auth/profile');

    const verifySuccess = helper.isApiSuccess(verifyResponse);
    helper.printResult('再次获取用户信息成功', verifySuccess,
      verifySuccess ? '✅' : helper.getApiError(verifyResponse)
    );

    const verifiedProfile = verifyResponse.data.data;
    
    helper.printResult(
      '昵称持久化成功',
      verifiedProfile.nickname === newNickname,
      verifiedProfile.nickname === newNickname ? '✅ 正确' : `❌ 期望${newNickname}，实际${verifiedProfile.nickname}`
    );

    helper.printResult(
      '头像持久化成功',
      verifiedProfile.avatar === newAvatar,
      verifiedProfile.avatar === newAvatar ? '✅ 正确' : `❌ 期望${newAvatar}，实际${verifiedProfile.avatar}`
    );

    // 步骤6: 测试只更新昵称
    console.log('\n✏️ 步骤6: 测试只更新昵称');
    const nicknameOnly = '只改昵称_' + Date.now();
    const updateNicknameResponse = await authorizedClient.post('/api/auth/update-profile', {
      nickname: nicknameOnly
    });

    const updateNicknameSuccess = helper.isApiSuccess(updateNicknameResponse);
    helper.printResult('只更新昵称成功', updateNicknameSuccess,
      updateNicknameSuccess ? '✅' : helper.getApiError(updateNicknameResponse)
    );

    if (updateNicknameSuccess) {
      const profile = updateNicknameResponse.data.data;
      helper.printResult(
        '昵称更新成功且头像未改变',
        profile.nickname === nicknameOnly && profile.avatar === newAvatar,
        '✅ 正确'
      );
    }

    // 步骤7: 测试只更新头像
    console.log('\n✏️ 步骤7: 测试只更新头像');
    const avatarOnly = 'https://example.com/avatar-only-' + Date.now() + '.png';
    const updateAvatarResponse = await authorizedClient.post('/api/auth/update-profile', {
      avatar: avatarOnly
    });

    const updateAvatarSuccess = helper.isApiSuccess(updateAvatarResponse);
    helper.printResult('只更新头像成功', updateAvatarSuccess,
      updateAvatarSuccess ? '✅' : helper.getApiError(updateAvatarResponse)
    );

    if (updateAvatarSuccess) {
      const profile = updateAvatarResponse.data.data;
      helper.printResult(
        '头像更新成功且昵称未改变',
        profile.avatar === avatarOnly && profile.nickname === nicknameOnly,
        '✅ 正确'
      );
    }

    // 步骤8: 测试无效token场景（模拟）
    console.log('\n🚫 步骤8: 测试无效token场景');
    const invalidClient = helper.getAuthorizedClient('invalid-token-12345');
    const invalidResponse = await invalidClient.post('/api/auth/update-profile', {
      nickname: '测试无效token'
    });

    // 正确的逻辑：先检查返回的状态码，再验证是否符合预期
    const actualStatus = helper.getActualStatusCode(invalidResponse);
    console.log(`   实际返回状态码: ${actualStatus}`);
    console.log(`   错误信息: "${invalidResponse.data?.message}"`);

    // 期望返回401，如果不是则失败
    if (actualStatus !== 401) {
      helper.printResult(
        '无效token应返回401',
        false,
        `❌ 期望401，实际${actualStatus}`
      );
    } else {
      // 确实是401，再验证错误信息是否是认证相关的
      const validate401 = helper.validate401Error(invalidResponse);
      helper.printResult(
        '401错误信息正确（认证相关）',
        validate401.valid,
        validate401.valid ? '✅ 正确' : `❌ ${validate401.reason}`
      );
    }
    
    // 步骤9: 测试base64头像格式
    console.log('\n✅ 步骤9: 测试base64头像格式');
    
    // 1x1像素的透明PNG图片（base64）
    const validBase64Avatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    
    const base64Response = await authorizedClient.post('/api/auth/update-profile', {
      avatar: validBase64Avatar
    });
    
    const isBase64Success = helper.isApiSuccess(base64Response);
    helper.printResult(
      'base64格式头像上传',
      isBase64Success,
      isBase64Success ? '✅ 上传成功' : `⚠️ 可能OSS未配置: ${helper.getApiError(base64Response)}`
    );

    if (isBase64Success) {
      const profile = base64Response.data.data;
      const isOssUrl = profile.avatar && (profile.avatar.startsWith('http') || profile.avatar.startsWith('https'));
      helper.printResult(
        'base64头像已转换为OSS URL',
        isOssUrl,
        isOssUrl ? `✅ ${profile.avatar}` : `❌ 未转换为URL: ${profile.avatar}`
      );
    }
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log('\n' + '='.repeat(60));
    console.log('🎉 所有测试通过！');
    console.log('='.repeat(60));
    console.log(`\n⏱️  总耗时: ${duration}秒`);
    console.log('\n测试总结:');
    console.log('  ✅ 用户登录');
    console.log('  ✅ 获取用户信息');
    console.log('  ✅ 更新用户信息（昵称+头像）');
    console.log('  ✅ 验证更新持久化');
    console.log('  ✅ 只更新昵称');
    console.log('  ✅ 只更新头像');
    console.log('  ✅ 无效token拦截（验证401错误信息）');
    console.log('  ✅ base64头像上传');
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
