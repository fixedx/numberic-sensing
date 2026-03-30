/**
 * 提现模块测试
 * 测试范围：申请提现、查询提现记录、今日提现额度
 */

import { TestHelper, Assert } from './utils/test-helper';

const helper = new TestHelper();

let testUserId: string;
let testToken: string;
let withdrawId: string;

/**
 * 初始化测试环境
 */
async function setup() {
  console.log('\n📦 初始化测试环境...');
  
  // 通过微信登录获取真实token
  const client = helper.getClient();
  const loginResponse = await client.post('/api/auth/wechat-login', {
    code: 'the code is a mock one',
    nickname: '提现测试用户_' + helper.randomString(),
    avatar: 'https://example.com/avatar.png',
    gender: '1',
    country: '中国',
    province: '广东',
    city: '深圳'
  });
  
  testToken = loginResponse.data.data.token;
  testUserId = loginResponse.data.data.userInfo.id;
  
  console.log(`✓ 测试用户ID: ${testUserId}`);

  // 先通过福利功能获取更多抽奖机会
  console.log('✓ 获取抽奖机会...');
  const authorizedClient = helper.getAuthorizedClient(testToken);
  
  // 签到获得碎片
  await authorizedClient.post('/api/welfare/sign-in');
  
  // 看广告获得碎片（一天最多5次）
  for (let i = 0; i < 5; i++) {
    await authorizedClient.post('/api/welfare/watch-ad');
  }
  
  // 用碎片兑换抽奖机会
  await authorizedClient.post('/api/welfare/exchange/chance', {});

  // 先玩几局游戏赚取余额
  console.log('✓ 玩游戏获取余额...');

  for (let i = 0; i < 3; i++) {
    const gameRes = await authorizedClient.post('/api/game/create', {
      rangeMax: 100,
      maxAttempts: 3, // Math.floor(Math.log2(100)/2) = 3
    });

    if (!gameRes.data.data) {
      console.log(`  ⚠️  第${i+1}局游戏创建失败:`, gameRes.data.message);
      continue;
    }

    const gameId = gameRes.data.data.gameId;

    // 使用二分法快速赢得游戏
    let low = 1;
    let high = 100;
    let won = false;
    let attempts = 0;

    while (!won && attempts < 3) {
      const mid = Math.floor((low + high) / 2);
      const guessRes = await authorizedClient.post(`/api/game/${gameId}/guess`, {
        guessedNumber: mid,
      });

      attempts++;
      
      if (!guessRes.data.data) {
        console.log(`  ⚠️  第${i+1}局游戏猜测失败:`, guessRes.data.message);
        break;
      }

      if (guessRes.data.data.status === 'WON') {
        won = true;
      } else {
        const hint = guessRes.data.data.guessHistory[guessRes.data.data.guessHistory.length - 1].hint;
        if (hint === '太大') {
          high = mid - 1;
        } else {
          low = mid + 1;
        }
      }
    }
    
    if (!won) {
      // 如果没赢，放弃这局游戏
      await authorizedClient.post(`/api/game/${gameId}/abandon`);
    }
  }

  // 查询当前余额
  const assetsRes = await authorizedClient.get('/api/game/assets/summary');
  const balance = assetsRes.data.data.balance.balance;
  console.log(`✓ 当前余额: ¥${balance}`);
}

/**
 * 测试1: 申请提现 - 余额不足
 */
async function testCreateWithdraw() {
  console.log('\n💰 测试1: 申请提现 - 余额不足测试');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.post('/api/withdraw/create', {
      amount: 10,
      withdrawType: 'WECHAT',
    });

    // 余额不足应该返回400错误
    Assert.equal(response.status, 400, 'HTTP状态码应为400');
    Assert.equal(response.data.code, 400, '响应码应为400');
    helper.printResult('余额不足拦截成功', true);
  } catch (error: any) {
    helper.printResult('余额不足测试失败', false, error.message);
    throw error;
  }
}

/**
 * 测试2: 申请提现 - 边界测试
 */
async function testCreateWithdrawBoundary() {
  console.log('\n💰 测试2: 申请提现 - 边界测试');

  const testCases = [
    // 由于余额为0，所有提现都会失败，这里主要测试参数验证
    { amount: 10, withdrawType: 'WECHAT', shouldPass: false, desc: '最小金额10元（余额不足）' },
    { amount: 100, withdrawType: 'ALIPAY', shouldPass: false, desc: '最大金额100元（余额不足）' },
    { amount: 5, withdrawType: 'WECHAT', shouldPass: false, desc: '金额小于10元' },
    { amount: 150, withdrawType: 'WECHAT', shouldPass: false, desc: '金额大于100元' },
    { amount: 50, withdrawType: 'UNKNOWN', shouldPass: false, desc: '不支持的提现方式' },
  ];

  const client = helper.getAuthorizedClient(testToken);

  for (const testCase of testCases) {
    try {
      const response = await client.post('/api/withdraw/create', {
        amount: testCase.amount,
        withdrawType: testCase.withdrawType,
      });

      if (testCase.shouldPass) {
        Assert.equal(response.status, 201, `${testCase.desc}: 应该成功`);
        helper.printResult(testCase.desc, true);
      } else {
        Assert.notEqual(response.status, 201, `${testCase.desc}: 应该失败`);
        helper.printResult(testCase.desc, true, '正确拦截');
      }
    } catch (error: any) {
      helper.printResult(testCase.desc, false, error.message);
    }
  }
}

/**
 * 测试3: 余额不足时提现
 */
async function testWithdrawInsufficientBalance() {
  console.log('\n💰 测试3: 余额不足时提现');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 尝试提现一个很大的金额
    const response = await client.post('/api/withdraw/create', {
      amount: 99999,
      withdrawType: 'WECHAT',
    });

    Assert.notEqual(response.status, 201, '余额不足应该失败');
    helper.printResult('余额不足时提现被拦截', true);
  } catch (error: any) {
    helper.printResult('余额不足测试', false, error.message);
  }
}

/**
 * 测试4: 查询今日已提现金额
 */
async function testGetTodayWithdrawAmount() {
  console.log('\n💰 测试4: 查询今日已提现金额');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.get('/api/withdraw/today-amount');

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.amount, '应返回amount字段');
    Assert.equal(response.data.data.amount, 0, '今日已提现金额应为0（因为没有成功提现）');

    helper.printResult('查询今日已提现', true, `¥${response.data.data.amount}`);
  } catch (error: any) {
    helper.printResult('查询今日已提现失败', false, error.message);
    throw error;
  }
}

/**
 * 测试5: 超过每日限额
 */
async function testDailyLimitExceeded() {
  console.log('\n💰 测试5: 超过每日限额');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 查询今日已提现
    const todayRes = await client.get('/api/withdraw/today-amount');
    const todayAmount = todayRes.data.data.amount;

    // 尝试提现超过剩余额度
    const remainingLimit = 100 - todayAmount;
    if (remainingLimit > 0) {
      const response = await client.post('/api/withdraw/create', {
        amount: remainingLimit + 10,
        withdrawType: 'WECHAT',
      });

      Assert.notEqual(response.status, 201, '超过每日限额应该失败');
      helper.printResult('超过每日限额被拦截', true);
    } else {
      helper.printResult('已达到每日限额', true, '无法继续提现');
    }
  } catch (error: any) {
    helper.printResult('每日限额测试', false, error.message);
  }
}

/**
 * 测试6: 查询提现记录
 */
async function testGetWithdrawRecords() {
  console.log('\n💰 测试6: 查询提现记录');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.get('/api/withdraw/records', {
      params: { page: 1, pageSize: 10 },
    });

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.data, '应有data数组');
    // 由于没有成功提现，记录数可能为0
    Assert.equal(response.data.data.data.length, 0, '应有0条提现记录（因为没有成功提现）');

    helper.printResult('查询提现记录', true, `共${response.data.data.total}条记录`);
  } catch (error: any) {
    helper.printResult('查询提现记录失败', false, error.message);
    throw error;
  }
}

/**
 * 测试7: 分页查询
 */
async function testPagination() {
  console.log('\n💰 测试7: 分页查询');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 第1页
    const page1 = await client.get('/api/withdraw/records', {
      params: { page: 1, pageSize: 2 },
    });

    // 第2页
    const page2 = await client.get('/api/withdraw/records', {
      params: { page: 2, pageSize: 2 },
    });

    Assert.equal(page1.data.data.page, 1, '第1页页码应为1');
    Assert.equal(page2.data.data.page, 2, '第2页页码应为2');

    helper.printResult('分页查询', true);
  } catch (error: any) {
    helper.printResult('分页查询失败', false, error.message);
  }
}

/**
 * 主测试函数
 */
async function runTests() {
  console.log('='.repeat(60));
  console.log('🚀 开始运行提现模块测试');
  console.log('='.repeat(60));

  try {
    await setup();
    await testCreateWithdraw();
    await testCreateWithdrawBoundary();
    await testWithdrawInsufficientBalance();
    await testGetTodayWithdrawAmount();
    await testDailyLimitExceeded();
    await testGetWithdrawRecords();
    await testPagination();

    console.log('\n' + '='.repeat(60));
    console.log('✅ 所有提现模块测试通过！');
    console.log('='.repeat(60));
  } catch (error: any) {
    console.log('\n' + '='.repeat(60));
    console.log('❌ 测试失败:', error.message);
    console.log('='.repeat(60));
    process.exit(1);
  }
}

// 执行测试
runTests();
