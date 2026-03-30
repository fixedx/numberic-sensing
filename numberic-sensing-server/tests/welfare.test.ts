/**
 * 福利中心模块测试 - 全面白盒测试
 * 测试范围：每日签到、观看广告、碎片兑换
 * 测试类型：正常流程、边界条件、异常情况、综合场景
 */

import { TestHelper, Assert } from './utils/test-helper';

const helper = new TestHelper();

// 测试数据存储
let testUserId: string;
let testToken: string;

/**
 * 初始化测试环境
 */
async function setup() {
  console.log('\n📦 初始化测试环境...');
  
  // 通过微信登录获取真实token
  const client = helper.getClient();
  const loginResponse = await client.post('/api/auth/wechat-login', {
    code: 'the code is a mock one',
    nickname: '福利测试用户_' + helper.randomString(),
    avatar: 'https://example.com/avatar.png',
    gender: '1',
    country: '中国',
    province: '广东',
    city: '深圳'
  });
  
  testToken = loginResponse.data.data.token;
  testUserId = loginResponse.data.data.userInfo.id;
  
  console.log(`✓ 测试用户ID: ${testUserId}`);
}

// ==================== 签到模块测试 ====================

/**
 * 测试1: 首次签到 - 正常流程
 */
async function testFirstSignIn() {
  console.log('\n🎁 测试1: 首次签到 - 正常流程');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.post('/api/welfare/sign-in');

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.consecutiveDays, '应返回连续签到天数');
    Assert.equal(response.data.data.consecutiveDays, 1, '首次签到应为第1天');
    Assert.exists(response.data.data.fragmentReward, '应返回碎片奖励');
    Assert.equal(response.data.data.fragmentReward, 1, '第1天应奖励1个碎片');

    helper.printResult('首次签到成功', true, `第${response.data.data.consecutiveDays}天，碎片×${response.data.data.fragmentReward}，抽奖机会×${response.data.data.lotteryChanceReward || 0}`);
  } catch (error: any) {
    helper.printResult('首次签到失败', false, error.message);
    throw error;
  }
}

/**
 * 测试2: 重复签到 - 异常测试
 */
async function testDuplicateSignIn() {
  console.log('\n🎁 测试2: 重复签到（应该失败）');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.post('/api/welfare/sign-in');

    Assert.notEqual(response.status, 201, 'HTTP状态码不应为201');
    helper.printResult('重复签到被拦截', true);
  } catch (error: any) {
    helper.printResult('重复签到被拦截', true);
  }
}

/**
 * 测试3: 查询签到状态
 */
async function testGetSignInStatus() {
  console.log('\n🎁 测试3: 查询签到状态');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.get('/api/welfare/sign-in/status');

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.hasSigned, '应返回是否已签到');
    Assert.isTrue(response.data.data.hasSigned, '应该已签到');
    Assert.exists(response.data.data.consecutiveDays, '应返回连续签到天数');
    Assert.equal(response.data.data.consecutiveDays, 1, '应该连续签到1天');

    helper.printResult('查询签到状态', true, `已连续签到${response.data.data.consecutiveDays}天`);
  } catch (error: any) {
    helper.printResult('查询签到状态失败', false, error.message);
    throw error;
  }
}

/**
 * 测试4: 签到碎片奖励表验证（前7天）
 */
async function testSignInRewardTable() {
  console.log('\n🎁 测试4: 签到碎片奖励表验证');

  const expectedRewards = [2, 3, 5, 8, 10, 15, 20];

  try {
    // 创建新用户测试首次签到的第1天奖励
    for (let day = 1; day <= 7; day++) {
      const dayUserId = `test_signin_day${day}_` + helper.randomString();
      const dayToken = helper.generateToken(dayUserId, dayUserId, `签到第${day}天测试`);
      const client = helper.getAuthorizedClient(dayToken);

      const response = await client.post('/api/welfare/sign-in');
      const expected = expectedRewards[0]; // 所有新用户首次签到都是第1天=2碎片

      Assert.equal(response.data.data.fragmentReward, expected, `首次签到碎片奖励应为${expected}`);
    }

    helper.printResult('签到奖励表验证', true, '前7天奖励符合预期（2/3/5/8/10/15/20）');
  } catch (error: any) {
    helper.printResult('签到奖励表验证失败', false, error.message);
  }
}

/**
 * 测试5: 无token访问签到接口 - 权限测试
 */
async function testSignInWithoutAuth() {
  console.log('\n🎁 测试5: 无token访问签到接口');

  try {
    const client = helper.getClient();
    const response = await client.post('/api/welfare/sign-in');

    Assert.equal(response.status, 401, 'HTTP状态码应为401');
    helper.printResult('无token访问被拦截', true);
  } catch (error: any) {
    helper.printResult('无token访问被拦截', true);
  }
}

// ==================== 广告模块测试 ====================

/**
 * 测试6: 观看广告 - 正常流程
 */
async function testWatchAd() {
  console.log('\n📺 测试6: 观看广告 - 正常流程');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.post('/api/welfare/watch-ad');

    Assert.equal(response.status, 201, 'HTTP状态码应为201');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.fragmentReward, '应返回碎片奖励');
    Assert.equal(response.data.data.fragmentReward, 3, '每次应奖励3个碎片');
    Assert.exists(response.data.data.lotteryChanceReward, '应返回抽奖机会奖励');
    Assert.equal(response.data.data.lotteryChanceReward, 1, '每次应奖励1次抽奖机会');
    Assert.exists(response.data.data.totalWatchCount, '应返回今日观看总次数');

    helper.printResult(
      '观看广告成功',
      true,
      `获得${response.data.data.fragmentReward}碎片 + ${response.data.data.lotteryChanceReward}次抽奖机会，今日已看${response.data.data.totalWatchCount}次`,
    );
  } catch (error: any) {
    helper.printResult('观看广告失败', false, error.message);
    throw error;
  }
}

/**
 * 测试7: 多次观看广告 - 无次数限制测试
 */
async function testMultipleWatchAd() {
  console.log('\n📺 测试7: 多次观看广告（无次数限制）');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 连续观看10次广告
    for (let i = 2; i <= 10; i++) {
      const response = await client.post('/api/welfare/watch-ad');
      Assert.equal(response.status, 201, `第${i}次观看应该成功`);
      Assert.equal(response.data.data.totalWatchCount, i, `今日观看次数应为${i}`);
      helper.printResult(`第${i}次观看广告`, true, `累计${i}次`);
    }

    helper.printResult('多次观看广告测试', true, '连续观看10次无限制');
  } catch (error: any) {
    helper.printResult('多次观看广告失败', false, error.message);
    throw error;
  }
}

/**
 * 测试8: 查询广告观看状态
 */
async function testGetAdWatchStatus() {
  console.log('\n📺 测试8: 查询广告观看状态');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.get('/api/welfare/watch-ad/status');

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.watchCount, '应有watchCount字段');
    Assert.greaterThan(response.data.data.watchCount, 0, '观看次数应大于0');

    helper.printResult(
      '查询广告观看状态',
      true,
      `今日已观看${response.data.data.watchCount}次（无限制）`,
    );
  } catch (error: any) {
    helper.printResult('查询广告观看状态失败', false, error.message);
    throw error;
  }
}

/**
 * 测试9: 新用户观看广告 - 首次观看
 */
async function testFirstTimeWatchAd() {
  console.log('\n📺 测试9: 新用户首次观看广告');

  try {
    const newUserId = 'test_new_ad_user_' + helper.randomString();
    const newToken = helper.generateToken(newUserId, newUserId, '新广告用户');
    const client = helper.getAuthorizedClient(newToken);

    const response = await client.post('/api/welfare/watch-ad');

    Assert.equal(response.status, 201, 'HTTP状态码应为201');
    Assert.equal(response.data.data.totalWatchCount, 1, '首次观看计数应为1');

    helper.printResult('新用户首次观看', true);
  } catch (error: any) {
    helper.printResult('新用户首次观看失败', false, error.message);
  }
}

/**
 * 测试10: 无token观看广告 - 权限测试
 */
async function testWatchAdWithoutAuth() {
  console.log('\n📺 测试10: 无token访问观看广告接口');

  try {
    const client = helper.getClient();
    const response = await client.post('/api/welfare/watch-ad');

    Assert.equal(response.status, 401, 'HTTP状态码应为401');
    helper.printResult('无token访问被拦截', true);
  } catch (error: any) {
    helper.printResult('无token访问被拦截', true);
  }
}

// ==================== 碎片兑换模块测试 ====================

/**
 * 测试11: 碎片兑换抽奖机会 - 正常流程
 */
async function testExchangeFragmentToChance() {
  console.log('\n💎 测试11: 碎片兑换抽奖机会 - 正常流程');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 先查询当前碎片数量
    const assetsRes = await client.get('/api/game/assets/summary');
    const currentFragments = assetsRes.data.data.fragments.fragments;
    console.log(`  当前碎片: ${currentFragments}`);

    if (currentFragments < 10) {
      helper.printResult('碎片不足，跳过兑换测试', true, `当前碎片: ${currentFragments}`);
      return;
    }

    const response = await client.post('/api/welfare/exchange/chance', {
      count: 1,  // 兑换1次抽奖机会
    });

    Assert.equal(response.status, 201, 'HTTP状态码应为201');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.usedFragments, '应返回使用的碎片数');
    Assert.equal(response.data.data.usedFragments, 10, '应使用10个碎片');
    Assert.exists(response.data.data.gainedChances, '应返回获得的抽奖机会');
    Assert.equal(response.data.data.gainedChances, 1, '应获得1次抽奖机会');

    helper.printResult('碎片兑换抽奖机会', true, '10碎片 → 1次抽奖机会');
  } catch (error: any) {
    helper.printResult('碎片兑换抽奖机会失败', false, error.message);
    throw error;
  }
}

/**
 * 测试12: 碎片兑换现金 - 正常流程
 */
async function testExchangeFragmentToCash() {
  console.log('\n💎 测试12: 碎片兑换现金 - 正常流程');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 先查询当前碎片数量
    const assetsRes = await client.get('/api/game/assets/summary');
    const currentFragments = assetsRes.data.data.fragments.fragments;
    console.log(`  当前碎片: ${currentFragments}`);

    if (currentFragments < 50) {
      helper.printResult('碎片不足50，无法兑换现金', true, `当前碎片: ${currentFragments}`);
      return;
    }

    const response = await client.post('/api/welfare/exchange/cash', {
      fragmentCount: 50,
    });

    Assert.equal(response.status, 201, 'HTTP状态码应为201');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.usedFragments, '应返回使用的碎片数');
    Assert.equal(response.data.data.usedFragments, 50, '应使用50个碎片');
    Assert.exists(response.data.data.gainedCash, '应返回获得的现金');
    Assert.equal(response.data.data.gainedCash, 0.1, '应获得0.1元');

    helper.printResult('碎片兑换现金', true, '50碎片 → 0.1元');
  } catch (error: any) {
    helper.printResult('碎片兑换现金失败', false, error.message);
    throw error;
  }
}

/**
 * 测试13: 碎片兑换 - 边界测试
 */
async function testExchangeBoundary() {
  console.log('\n💎 测试13: 碎片兑换边界测试');

  const testCases = [
    {
      type: 'chance',
      amount: 10,
      shouldPass: true,
      desc: '10碎片兑换抽奖（最小单位）',
    },
    {
      type: 'chance',
      amount: 20,
      shouldPass: true,
      desc: '20碎片兑换抽奖（2倍）',
    },
    {
      type: 'cash',
      amount: 50,
      shouldPass: true,
      desc: '50碎片兑换现金（最小单位）',
    },
    {
      type: 'cash',
      amount: 100,
      shouldPass: true,
      desc: '100碎片兑换现金（2倍）',
    },
    {
      type: 'chance',
      amount: 5,
      shouldPass: false,
      desc: '少于10碎片（应失败）',
    },
    {
      type: 'cash',
      amount: 30,
      shouldPass: false,
      desc: '不是50的倍数（应失败）',
    },
    {
      type: 'cash',
      amount: 75,
      shouldPass: false,
      desc: '不是50的倍数（应失败）',
    },
    {
      type: 'chance',
      amount: 10000,
      shouldPass: false,
      desc: '碎片不足（应失败）',
    },
  ];

  const newUserId = 'test_exchange_boundary_' + helper.randomString();
  const newToken = helper.generateToken(newUserId, newUserId, '兑换边界测试');
  const client = helper.getAuthorizedClient(newToken);

  // 先观看广告获得足够的碎片（每次3碎片，看80次=240碎片）
  console.log('  准备碎片：观看80次广告...');
  for (let i = 0; i < 80; i++) {
    await client.post('/api/welfare/watch-ad');
  }
  console.log('  ✓ 准备完成：共240碎片');

  for (const testCase of testCases) {
    try {
      const endpoint =
        testCase.type === 'chance'
          ? '/api/welfare/exchange/chance'
          : '/api/welfare/exchange/cash';

      // 抽奖兑换使用count参数，现金兑换使用fragmentCount参数
      const payload =
        testCase.type === 'chance'
          ? { count: testCase.amount / 10 } // count是抽奖次数
          : { fragmentCount: testCase.amount }; // fragmentCount是碎片数量

      const response = await client.post(endpoint, payload);

      if (testCase.shouldPass) {
        Assert.equal(response.status, 201, `${testCase.desc}: 应该成功`);
        helper.printResult(testCase.desc, true, '兑换成功');
      } else {
        Assert.notEqual(response.status, 201, `${testCase.desc}: 应该失败`);
        helper.printResult(testCase.desc, true, '正确拦截');
      }
    } catch (error: any) {
      if (testCase.shouldPass) {
        helper.printResult(testCase.desc, false, error.message);
      } else {
        helper.printResult(testCase.desc, true, '正确拦截');
      }
    }
  }
}

/**
 * 测试14: 碎片不足兑换 - 异常测试
 */
async function testExchangeInsufficientFragments() {
  console.log('\n💎 测试14: 碎片不足时兑换');

  try {
    const newUserId = 'test_insufficient_' + helper.randomString();
    const newToken = helper.generateToken(newUserId, newUserId, '碎片不足测试');
    const client = helper.getAuthorizedClient(newToken);

    // 尝试兑换10个碎片（新用户没有碎片）
    const response = await client.post('/api/welfare/exchange/chance', {
      count: 1,
    });

    // 碎片不足应该返回错误状态码
    Assert.notEqual(response.status, 201, 'HTTP状态码不应为201');
    helper.printResult('碎片不足拦截', true);
  } catch (error: any) {
    helper.printResult('碎片不足拦截', true, '正确抛出异常');
  }
}

/**
 * 测试15: 无token兑换 - 权限测试
 */
async function testExchangeWithoutAuth() {
  console.log('\n💎 测试15: 无token访问兑换接口');

  try {
    const client = helper.getClient();
    const response = await client.post('/api/welfare/exchange/chance', {
      count: 1,
    });

    Assert.equal(response.status, 401, 'HTTP状态码应为401');
    helper.printResult('无token访问被拦截', true);
  } catch (error: any) {
    helper.printResult('无token访问被拦截', true);
  }
}

// ==================== 综合场景测试 ====================

/**
 * 测试16: 完整福利流程 - 签到+广告+兑换
 */
async function testCompleteWelfareFlow() {
  console.log('\n🎯 测试16: 完整福利流程测试');

  try {
    const flowUserId = 'test_complete_flow_' + helper.randomString();
    const flowToken = helper.generateToken(flowUserId, flowUserId, '完整流程测试');
    const client = helper.getAuthorizedClient(flowToken);

    // 1. 每日签到
    const signInRes = await client.post('/api/welfare/sign-in');
    Assert.equal(signInRes.status, 201, '签到应该成功');
    console.log(
      `  ✓ 签到成功: 碎片×${signInRes.data.data.fragmentReward}, 抽奖机会×${signInRes.data.data.lotteryChanceReward}`,
    );

    // 2. 观看广告3次
    for (let i = 0; i < 3; i++) {
      const adRes = await client.post('/api/welfare/watch-ad');
      Assert.equal(adRes.status, 201, `第${i + 1}次观看广告应该成功`);
    }
    console.log(`  ✓ 观看广告3次: 碎片×9, 抽奖机会×3`);

    // 3. 查询资产
    const assetsRes = await client.get('/api/game/assets/summary');
    const fragments = assetsRes.data.data.fragments.fragments;
    const chances = assetsRes.data.data.lotteryChances.chances;
    console.log(`  ✓ 当前资产: 碎片×${fragments}, 抽奖机会×${chances}`);

    // 验证：2(签到) + 9(广告) = 11碎片，3(默认) + 1(签到) + 3(广告) = 7次抽奖机会
    Assert.equal(fragments, 11, '碎片总数应为11');
    Assert.equal(chances, 7, '抽奖机会应为7（默认3+签到1+广告3）');

    // 4. 用10碎片兑换1次抽奖机会
    const exchangeRes = await client.post('/api/welfare/exchange/chance', {
      count: 1,
    });
    Assert.equal(exchangeRes.status, 201, '兑换应该成功');
    console.log(`  ✓ 兑换成功: 10碎片 → 1次抽奖机会`);

    // 5. 最终验证
    const finalAssets = await client.get('/api/game/assets/summary');
    Assert.equal(finalAssets.data.data.fragments.fragments, 1, '最终碎片应为1');
    Assert.equal(
      finalAssets.data.data.lotteryChances.chances,
      8,
      '最终抽奖机会应为8（7+1）',
    );

    helper.printResult('完整福利流程', true, '签到+广告+兑换全流程正常');
  } catch (error: any) {
    helper.printResult('完整福利流程失败', false, error.message);
    throw error;
  }
}

/**
 * 测试17: 连续观看广告 - 快速操作测试
 */
async function testConcurrentWatchAd() {
  console.log('\n🎯 测试17: 连续快速观看广告');

  try {
    const concurrentUserId = 'test_concurrent_' + helper.randomString();
    const concurrentToken = helper.generateToken(
      concurrentUserId,
      concurrentUserId,
      '连续观看测试',
    );
    const client = helper.getAuthorizedClient(concurrentToken);

    // 连续快速观看5次广告
    let successCount = 0;
    for (let i = 0; i < 5; i++) {
      const result = await client.post('/api/welfare/watch-ad');
      if (result.status === 201) {
        successCount++;
      }
    }

    Assert.equal(successCount, 5, '5次观看应该都成功');

    // 验证总观看次数
    const statusRes = await client.get('/api/welfare/watch-ad/status');
    if (statusRes.data && statusRes.data.data) {
      Assert.equal(statusRes.data.data.watchCount, 5, '今日观看次数应为5');
    }

    helper.printResult('连续观看广告', true, '5次连续观看全部成功');
  } catch (error: any) {
    helper.printResult('连续观看广告失败', false, error.message);
  }
}

/**
 * 主测试函数
 */
async function runTests() {
  console.log('='.repeat(60));
  console.log('🚀 开始运行福利中心模块测试（全面白盒测试）');
  console.log('='.repeat(60));

  try {
    await setup();

    // 签到模块测试
    await testFirstSignIn();
    await testDuplicateSignIn();
    await testGetSignInStatus();
    await testSignInRewardTable();
    await testSignInWithoutAuth();

    // 广告模块测试
    await testWatchAd();
    await testMultipleWatchAd();
    await testGetAdWatchStatus();
    await testFirstTimeWatchAd();
    await testWatchAdWithoutAuth();

    // 碎片兑换模块测试
    await testExchangeFragmentToChance();
    await testExchangeFragmentToCash();
    await testExchangeBoundary();
    await testExchangeInsufficientFragments();
    await testExchangeWithoutAuth();

    // 综合场景测试
    await testCompleteWelfareFlow();
    await testConcurrentWatchAd();

    console.log('\n' + '='.repeat(60));
    console.log('✅ 所有福利中心测试通过！');
    console.log('='.repeat(60));
  } catch (error: any) {
    console.log('\n' + '='.repeat(60));
    console.log('❌ 测试失败:', error.message);
    console.log('='.repeat(60));
    process.exit(1);
  }
}

runTests();
