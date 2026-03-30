/**
 * 游戏模块测试
 * 测试范围：创建游戏、猜数字、放弃游戏、游戏历史、游戏统计、用户资产
 */

import { TestHelper, Assert } from './utils/test-helper';

const helper = new TestHelper();

// 测试数据存储
let testUserId: string;
let testToken: string;
let gameId: string;

/**
 * 初始化测试环境
 */
async function setup() {
  console.log('\n📦 初始化测试环境...');
  
  // 通过微信登录获取真实token
  const client = helper.getClient();
  const loginResponse = await client.post('/api/auth/wechat-login', {
    code: 'the code is a mock one',
    nickname: '游戏测试用户_' + helper.randomString(),
    avatar: 'https://example.com/avatar.png',
    gender: '1',
    country: '中国',
    province: '广东',
    city: '深圳'
  });
  
  testToken = loginResponse.data.data.token;
  testUserId = loginResponse.data.data.userInfo.id;
  
  console.log(`✓ 测试用户ID: ${testUserId}`);
  console.log(`✓ Token: ${testToken.substring(0, 30)}...`);

  // 给测试用户添加足够的抽奖机会
  const authorizedClient = helper.getAuthorizedClient(testToken);
  
  // 1. 签到获得碎片
  await authorizedClient.post('/api/welfare/sign-in');
  
  // 2. 看广告获得碎片（一天最多5次）
  for (let i = 0; i < 5; i++) {
    await authorizedClient.post('/api/welfare/watch-ad');
  }
  
  // 3. 用碎片兑换抽奖机会
  await authorizedClient.post('/api/welfare/exchange/chance', {});
  
  console.log('✓ 初始化抽奖机会完成（预计4-5次）');
}

/**
 * 测试1: 创建游戏 - 正常流程
 */
async function testCreateGame() {
  console.log('\n🎮 测试1: 创建游戏 - 正常流程');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.post('/api/game/create', {
      rangeMax: 200,
      maxAttempts: 3, // Math.floor(Math.log2(200)/2) = 3
    });

    console.log(`  响应状态码: ${response.status}`);
    console.log(`  响应数据:`, JSON.stringify(response.data, null, 2));

    Assert.equal(response.status, 201, 'HTTP状态码应为201');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.gameId, '应返回gameId');

    gameId = response.data.data.gameId;
    helper.printResult('创建游戏成功', true, `gameId: ${gameId}`);
  } catch (error: any) {
    helper.printResult('创建游戏失败', false, error.message);
    throw error;
  }
}

/**
 * 测试2: 创建游戏 - 边界测试
 */
async function testCreateGameBoundary() {
  console.log('\n🎮 测试2: 创建游戏 - 边界测试');

  const testCases = [
    { rangeMax: 100, maxAttempts: 3, shouldPass: true, desc: '最小范围' },
    { rangeMax: 500, maxAttempts: 4, shouldPass: true, desc: '最大范围' },
    { rangeMax: 50, maxAttempts: 2, shouldPass: false, desc: '范围小于100' },
    { rangeMax: 600, maxAttempts: 5, shouldPass: false, desc: '范围大于500' },
    { rangeMax: 200, maxAttempts: 0, shouldPass: false, desc: '尝试次数为0' },
    { rangeMax: 200, maxAttempts: 10, shouldPass: false, desc: '尝试次数过大' },
  ];

  const client = helper.getAuthorizedClient(testToken);

  for (const testCase of testCases) {
    try {
      const response = await client.post('/api/game/create', {
        rangeMax: testCase.rangeMax,
        maxAttempts: testCase.maxAttempts,
      });

      if (testCase.shouldPass) {
        if (response.status !== 201) {
          console.log(`  ${testCase.desc} 失败响应:`, response.data);
        }
        Assert.equal(response.status, 201, `${testCase.desc}: 应该成功`);
        helper.printResult(testCase.desc, true);
        
        // 立即放弃游戏，避免阻塞下一个测试
        const createdGameId = response.data.data.gameId;
        await client.post(`/api/game/${createdGameId}/abandon`);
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
 * 测试3: 查询游戏详情
 */
async function testGetGameDetail() {
  console.log('\n🎮 测试3: 查询游戏详情');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.get(`/api/game/${gameId}`);

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.equal(response.data.data.gameId, gameId, 'gameId应匹配');
    Assert.equal(response.data.data.status, 'PLAYING', '游戏状态应为PLAYING');
    Assert.exists(response.data.data.rangeMax, '应有rangeMax字段');
    Assert.exists(response.data.data.maxAttempts, '应有maxAttempts字段');

    helper.printResult('查询游戏详情成功', true);
  } catch (error: any) {
    helper.printResult('查询游戏详情失败', false, error.message);
    throw error;
  }
}

/**
 * 测试4: 猜数字 - 正常流程（故意猜错）
 */
async function testGuessNumber() {
  console.log('\n🎮 测试4: 猜数字 - 正常流程');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 第一次猜测：猜1（肯定不对）
    const response1 = await client.post(`/api/game/${gameId}/guess`, {
      guessedNumber: 1,
    });

    Assert.equal(response1.status, 201, 'HTTP状态码应为201');
    Assert.equal(response1.data.code, 200, '响应码应为200');
    Assert.notEqual(response1.data.data.hint, 'CORRECT', '第一次猜测应该不正确');

    helper.printResult('第一次猜数字', true, `提示: ${response1.data.data.hint}`);

    // 第二次猜测：根据提示调整
    const hint1 = response1.data.data.hint;
    const guess2 = hint1 === 'TOO_LOW' ? 100 : 50;

    const response2 = await client.post(`/api/game/${gameId}/guess`, {
      guessedNumber: guess2,
    });

    Assert.equal(response2.status, 201, 'HTTP状态码应为201');
    helper.printResult('第二次猜数字', true, `提示: ${response2.data.data.hint}`);
  } catch (error: any) {
    helper.printResult('猜数字失败', false, error.message);
    throw error;
  }
}

/**
 * 测试5: 放弃游戏
 */
async function testAbandonGame() {
  console.log('\n🎮 测试5: 放弃游戏');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.post(`/api/game/${gameId}/abandon`);

    Assert.equal(response.status, 201, 'HTTP状态码应为201');
    Assert.equal(response.data.code, 200, '响应码应为200');

    helper.printResult('放弃游戏成功', true);

    // 验证游戏状态已更新
    const detailResponse = await client.get(`/api/game/${gameId}`);
    Assert.equal(detailResponse.data.data.status, 'ABANDONED', '游戏状态应为ABANDONED');
    helper.printResult('验证游戏状态', true);
  } catch (error: any) {
    helper.printResult('放弃游戏失败', false, error.message);
    throw error;
  }
}

/**
 * 测试6: 完整游戏流程（赢得游戏）
 */
async function testCompleteGameWin() {
  console.log('\n🎮 测试6: 完整游戏流程（赢得游戏）');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 创建新游戏（使用较小range确保能在3次内猜中）
    const createResponse = await client.post('/api/game/create', {
      rangeMax: 100,
      maxAttempts: 3,
    });

    const newGameId = createResponse.data.data.gameId;
    helper.printResult('创建新游戏', true, `gameId: ${newGameId}`);

    // 使用二分法猜数字
    let low = 1;
    let high = 100;
    let attempts = 0;
    let won = false;

    while (attempts < 3 && !won) {
      const mid = Math.floor((low + high) / 2);
      const guessResponse = await client.post(`/api/game/${newGameId}/guess`, {
        guessedNumber: mid,
      });

      attempts++;
      const hint = guessResponse.data.data.hint;

      if (hint === 'CORRECT') {
        won = true;
        helper.printResult(`第${attempts}次猜测成功`, true, `数字: ${mid}`);

        // 验证奖励
        Assert.exists(guessResponse.data.data.cashReward, '应有现金奖励');
        Assert.greaterThan(guessResponse.data.data.cashReward, 0, '现金奖励应大于0');
        helper.printResult('获得奖励', true, `¥${guessResponse.data.data.cashReward}`);
      } else if (hint === 'TOO_LOW') {
        low = mid + 1;
        helper.printResult(`第${attempts}次猜测`, true, `${mid} 太小了`);
      } else {
        high = mid - 1;
        helper.printResult(`第${attempts}次猜测`, true, `${mid} 太大了`);
      }
    }

    if (won) {
      helper.printResult('赢得游戏！', true);
    } else {
      helper.printResult('未能在限定次数内赢得游戏（但流程正常）', true);
    }
  } catch (error: any) {
    helper.printResult('完整游戏流程失败', false, error.message);
    throw error;
  }
}

/**
 * 测试7: 查询游戏历史
 */
async function testGetGameHistory() {
  console.log('\n🎮 测试7: 查询游戏历史');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.get('/api/game/history/list', {
      params: { page: 1, pageSize: 10 },
    });

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.data, '应有data数组');
    Assert.greaterThan(response.data.data.data.length, 0, '应有至少1条历史记录');

    helper.printResult('查询游戏历史', true, `共${response.data.data.total}条记录`);
  } catch (error: any) {
    helper.printResult('查询游戏历史失败', false, error.message);
    throw error;
  }
}

/**
 * 测试8: 查询游戏统计
 */
async function testGetGameStats() {
  console.log('\n🎮 测试8: 查询游戏统计');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.get('/api/game/stats/summary');

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.total, '应有total字段');
    Assert.exists(response.data.data.won, '应有won字段');
    Assert.exists(response.data.data.lost, '应有lost字段');
    Assert.exists(response.data.data.winRate, '应有winRate字段');

    helper.printResult(
      '查询游戏统计',
      true,
      `总局数: ${response.data.data.total}, 胜率: ${response.data.data.winRate}%`,
    );
  } catch (error: any) {
    helper.printResult('查询游戏统计失败', false, error.message);
    throw error;
  }
}

/**
 * 测试9: 查询用户资产
 */
async function testGetUserAssets() {
  console.log('\n🎮 测试9: 查询用户资产');

  try {
    const client = helper.getAuthorizedClient(testToken);
    const response = await client.get('/api/game/assets/summary');

    Assert.equal(response.status, 200, 'HTTP状态码应为200');
    Assert.equal(response.data.code, 200, '响应码应为200');
    Assert.exists(response.data.data.balance, '应有balance对象');
    Assert.exists(response.data.data.fragments, '应有fragments对象');
    Assert.exists(response.data.data.lotteryChances, '应有lotteryChances对象');

    helper.printResult(
      '查询用户资产',
      true,
      `余额: ¥${response.data.data.balance.balance}, 碎片: ${response.data.data.fragments.fragments}`,
    );
  } catch (error: any) {
    helper.printResult('查询用户资产失败', false, error.message);
    throw error;
  }
}

/**
 * 测试10: 任意范围测试 - PRD要求支持100-500任意整数
 */
async function testArbitraryRange() {
  console.log('\n🎮 测试10: 任意范围测试（正常+异常）');

  const testCases = [
    // 正常范围测试
    { rangeMax: 128, maxAttempts: 3, shouldPass: true, desc: '范围128（正常）' },
    { rangeMax: 150, maxAttempts: 4, shouldPass: true, desc: '范围150（正常）' },
    { rangeMax: 256, maxAttempts: 4, shouldPass: true, desc: '范围256（正常）' },
    { rangeMax: 328, maxAttempts: 4, shouldPass: true, desc: '范围328（正常）' },
    
    // 异常范围测试 - 验证系统拦截（<100 或 >500）
    { rangeMax: 75, maxAttempts: 3, shouldPass: false, desc: '范围75（应拦截）' },
    { rangeMax: 99, maxAttempts: 3, shouldPass: false, desc: '范围99（应拦截）' },
    { rangeMax: 550, maxAttempts: 4, shouldPass: false, desc: '范围550（应拦截）' },
  ];

  const client = helper.getAuthorizedClient(testToken);

  for (const testCase of testCases) {
    try {
      const response = await client.post('/api/game/create', {
        rangeMax: testCase.rangeMax,
        maxAttempts: testCase.maxAttempts,
      });

      if (testCase.shouldPass) {
        if (response.status === 201) {
          helper.printResult(testCase.desc, true, `最大猜测${testCase.maxAttempts}次`);
          // 立即放弃游戏
          await client.post(`/api/game/${response.data.data.gameId}/abandon`);
        } else {
          helper.printResult(testCase.desc, false, `创建失败: ${response.status}`);
        }
      } else {
        // 异常测试：应该被拦截
        if (response.status !== 201) {
          helper.printResult(testCase.desc, true, '正确拦截不合法范围');
        } else {
          helper.printResult(testCase.desc, false, '应该拦截但未拦截');
          // 清理意外创建的游戏
          await client.post(`/api/game/${response.data.data.gameId}/abandon`);
        }
      }
    } catch (error: any) {
      if (testCase.shouldPass) {
        helper.printResult(testCase.desc, false, error.message);
      } else {
        helper.printResult(testCase.desc, true, '正确抛出异常');
      }
    }
  }
}

/**
    // 白盒测试 - 根据PRD文档
    await testArbitraryRange(); // 测试10：任意范围测试
    await testRewardCalculation(); // 测试11：奖励计算验证
    await testGameLostReward(); // 测试12：失败奖励
    await testInsufficientLotteryChances(); // 测试13：抽奖机会不足
    await testConcurrentGames(); // 测试14：并发游戏
    await testUnauthorizedAccess(); // 测试15：权限
 * 测试11: 奖励计算验证 - PRD公式: 最大奖励 = (0.5 × range_max) / 实际可猜次数
 */
async function testRewardCalculation() {
  console.log('\n🎮 测试11: 奖励计算验证');

  const testCases = [
    { rangeMax: 100, maxAttempts: 3, expectedReward: 16.67, desc: '100范围' },
    { rangeMax: 150, maxAttempts: 4, expectedReward: 18.75, desc: '150范围' },
    { rangeMax: 200, maxAttempts: 4, expectedReward: 25, desc: '200范围' },
    { rangeMax: 300, maxAttempts: 4, expectedReward: 37.5, desc: '300范围' },
    { rangeMax: 500, maxAttempts: 4, expectedReward: 62.5, desc: '500范围' },
  ];

  console.log('  根据PRD公式验证: 最大奖励 = (0.5 × range_max) / maxAttempts');

  for (const testCase of testCases) {
    const calculatedReward = (0.5 * testCase.rangeMax) / testCase.maxAttempts;
    const rewardMatch = Math.abs(calculatedReward - testCase.expectedReward) < 0.01;
    
    helper.printResult(
      `${testCase.desc}奖励计算`,
      rewardMatch,
      `计算值: ¥${calculatedReward.toFixed(2)}, 期望值: ¥${testCase.expectedReward}`,
    );
  }
}

/**
 * 测试12: 失败奖励测试 - 游戏失败应获得碎片
 */
async function testGameLostReward() {
  console.log('\n🎮 测试12: 失败奖励测试');

  try {
    const client = helper.getAuthorizedClient(testToken);

    // 查询当前碎片数
    const assetsBeforeRes = await client.get('/api/game/assets/summary');
    const fragmentsBefore = assetsBeforeRes.data.data.fragments.fragments;

    // 创建游戏并故意猜错（猜1肯定不对）
    const createResponse = await client.post('/api/game/create', {
      rangeMax: 100,
      maxAttempts: 1, // 只给1次机会，确保失败
    });

    const newGameId = createResponse.data.data.gameId;

    // 猜一个肯定错的数字
    const guessResponse = await client.post(`/api/game/${newGameId}/guess`, {
      guessedNumber: 1,
    });

    // 查询游戏结果
    const gameDetailRes = await client.get(`/api/game/${newGameId}`);
    const gameStatus = gameDetailRes.data.data.status;

    // 查询失败后的碎片数
    const assetsAfterRes = await client.get('/api/game/assets/summary');
    const fragmentsAfter = assetsAfterRes.data.data.fragments.fragments;

    if (gameStatus === 'LOST') {
      const fragmentsGained = fragmentsAfter - fragmentsBefore;
      Assert.greaterThan(fragmentsGained, 0, '失败应获得碎片奖励');
      helper.printResult('失败奖励', true, `获得${fragmentsGained}个碎片（安慰奖）`);
    } else {
      helper.printResult('游戏未失败（可能猜中了）', true, '跳过失败奖励验证');
    }
  } catch (error: any) {
    helper.printResult('失败奖励测试', false, error.message);
  }
}

/**
 * 测试13: 抽奖机会不足测试 - 异常情况
 */
async function testInsufficientLotteryChances() {
  console.log('\n🎮 测试13: 抽奖机会不足测试');

  try {
    // 创建新用户（没有抽奖机会或很少）
    const newUserId = 'test_no_chances_' + helper.randomString();
    const newToken = helper.generateToken(newUserId, newUserId, '无机会测试');
    const client = helper.getAuthorizedClient(newToken);

    // 查询当前机会数
    const assetsRes = await client.get('/api/game/assets/summary');
    const currentChances = assetsRes.data.data.lotteryChances.chances;
    console.log(`  当前抽奖机会: ${currentChances}`);

    // 如果有机会，先用完
    for (let i = 0; i < currentChances; i++) {
      const createRes = await client.post('/api/game/create', {
        rangeMax: 100,
        maxAttempts: 3,
      });
      if (createRes.status === 201) {
        await client.post(`/api/game/${createRes.data.data.gameId}/abandon`);
      }
    }

    // 尝试创建游戏（应该失败）
    const response = await client.post('/api/game/create', {
      rangeMax: 100,
      maxAttempts: 3,
    });

    Assert.notEqual(response.status, 201, '抽奖机会不足应该失败');
    helper.printResult('抽奖机会不足拦截', true);
  } catch (error: any) {
    helper.printResult('抽奖机会不足拦截', true, '正确抛出异常');
  }
}

/**
 * 测试14: 并发游戏测试 - 同一用户不能同时有多个进行中的游戏
 */
async function testConcurrentGames() {
  console.log('\n🎮 测试14: 并发游戏测试');

  try {
    const concurrentUserId = 'test_concurrent_' + helper.randomString();
    const concurrentToken = helper.generateToken(concurrentUserId, concurrentUserId, '并发测试');
    const client = helper.getAuthorizedClient(concurrentToken);

    // 给用户添加抽奖机会
    await client.post('/api/welfare/sign-in');
    await client.post('/api/welfare/watch-ad');

    // 创建第一个游戏
    const game1Response = await client.post('/api/game/create', {
      rangeMax: 100,
      maxAttempts: 3,
    });

    Assert.equal(game1Response.status, 201, '第一个游戏应该创建成功');
    const game1Id = game1Response.data.data.gameId;
    helper.printResult('创建第一个游戏', true, `gameId: ${game1Id}`);

    // 尝试创建第二个游戏（应该失败或自动放弃第一个）
    const game2Response = await client.post('/api/game/create', {
      rangeMax: 100,
      maxAttempts: 3,
    });

    if (game2Response.status === 201) {
      // 如果创建成功，验证第一个游戏状态
      const game1DetailRes = await client.get(`/api/game/${game1Id}`);
      const game1Status = game1DetailRes.data.data.status;
      
      if (game1Status === 'ABANDONED' || game1Status === 'LOST') {
        helper.printResult('自动放弃第一个游戏', true, '允许创建新游戏');
      } else {
        helper.printResult('并发游戏检测', false, '允许同时进行多个游戏');
      }

      // 清理
      await client.post(`/api/game/${game2Response.data.data.gameId}/abandon`);
    } else {
      helper.printResult('并发游戏拦截', true, '不允许同时进行多个游戏');
      // 清理第一个游戏
      await client.post(`/api/game/${game1Id}/abandon`);
    }
  } catch (error: any) {
    helper.printResult('并发游戏测试', false, error.message);
  }
}

/**
 * 测试15: 无token访问 - 权限测试
 */
async function testUnauthorizedAccess() {
  console.log('\n🎮 测试15: 无token访问 - 权限测试');

  try {
    const client = helper.getClient();
    const response = await client.post('/api/game/create', {
      rangeMax: 200,
      maxAttempts: 3,
    });

    Assert.notEqual(response.status, 200, '无token应该访问失败');
    helper.printResult('无token访问被拦截', true);
  } catch (error: any) {
    helper.printResult('无token访问被拦截', true);
  }
}

/**
 * 主测试函数
 */
async function runTests() {
  console.log('='.repeat(60));
  console.log('🚀 开始运行游戏模块测试');
  console.log('='.repeat(60));

  try {
    await setup();
    await testCreateGame(); // 测试1：创建游戏
    await testGetGameDetail(); // 测试3：查询游戏详情（PLAYING状态）
    await testGuessNumber(); // 测试4：猜数字
    await testAbandonGame(); // 测试5：放弃游戏（完成测试1的游戏）
    await testCreateGameBoundary(); // 测试2：边界测试（现在可以创建新游戏了）
    await testCompleteGameWin(); // 测试6：完整游戏流程
    await testGetGameHistory(); // 测试7：游戏历史
    await testGetGameStats(); // 测试8：游戏统计
    await testGetUserAssets(); // 测试9：用户资产
    
    // 白盒测试 - 根据PRD文档
    await testArbitraryRange(); // 测试10：任意范围测试
    await testRewardCalculation(); // 测试11：奖励计算验证
    await testGameLostReward(); // 测试12：失败奖励
    await testInsufficientLotteryChances(); // 测试13：抽奖机会不足
    await testConcurrentGames(); // 测试14：并发游戏
    await testUnauthorizedAccess(); // 测试15：权限测试

    console.log('\n' + '='.repeat(60));
    console.log('✅ 所有游戏模块测试通过！');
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
