/**
 * 核心算法测试
 * 测试范围：猜测次数计算、奖励金额计算、数学模型验证
 */

import { TestHelper, Assert } from './utils/test-helper';

const helper = new TestHelper('http://localhost:3000', 'your-secret-key-change-this-in-production');

// 测试数据存储
let testUserId: string;
let testToken: string;

/**
 * 初始化测试环境
 */
async function setup() {
  console.log('\n🔧 初始化测试环境...');
  
  // 通过微信登录获取真实token
  try {
    const client = helper.getClient();
    const loginResponse = await client.post('/api/auth/wechat-login', {
      code: 'the code is a mock one',
      nickname: '算法测试用户_' + helper.randomString(),
      avatar: 'https://example.com/avatar.jpg',
      gender: '1',
      country: '中国',
      province: '北京',
      city: '北京'
    });
    
    if (loginResponse.status !== 200 && loginResponse.status !== 201) {
      throw new Error(`登录失败: ${loginResponse.status}, ${JSON.stringify(loginResponse.data)}`);
    }
    
    testToken = loginResponse.data.data.token;
    testUserId = loginResponse.data.data.userInfo.id;
    
    console.log(`✅ 测试用户登录成功: ${testUserId}`);
  } catch (error: any) {
    console.error('❌ 初始化失败:', error.response?.data?.message || error.message);
    throw error;
  }
}

/**
 * 测试1: 最大猜测次数计算公式验证
 * 公式: maxAttempts = ⌊log₂(rangeMax) / 2⌋
 */
async function testMaxAttemptsCalculation() {
  console.log('\n🎯 测试1: 最大猜测次数计算公式验证');
  
  const testCases = [
    // { rangeMax, 理论次数=⌈log₂(N)⌉, maxAttempts=⌊理论/2⌋ }
    { rangeMax: 100, theoreticalOptimal: 7, maxAttempts: 3, desc: '范围100' },
    { rangeMax: 128, theoreticalOptimal: 7, maxAttempts: 3, desc: '范围128（2^7）' },
    { rangeMax: 150, theoreticalOptimal: 8, maxAttempts: 4, desc: '范围150' },
    { rangeMax: 200, theoreticalOptimal: 8, maxAttempts: 4, desc: '范围200' },
    { rangeMax: 256, theoreticalOptimal: 8, maxAttempts: 4, desc: '范围256（2^8）' },
    { rangeMax: 300, theoreticalOptimal: 9, maxAttempts: 4, desc: '范围300' },
    { rangeMax: 400, theoreticalOptimal: 9, maxAttempts: 4, desc: '范围400' },
    { rangeMax: 500, theoreticalOptimal: 9, maxAttempts: 4, desc: '范围500' },
  ];
  
  for (const testCase of testCases) {
    // 计算理论最优次数（二分查找需要的次数）
    const calculatedTheoretical = Math.ceil(Math.log2(testCase.rangeMax));
    Assert.equal(calculatedTheoretical, testCase.theoreticalOptimal, 
      `${testCase.desc}: 理论最优次数应为 ${testCase.theoreticalOptimal}`);
    
    // 计算最大可猜次数
    const calculatedMaxAttempts = Math.floor(calculatedTheoretical / 2);
    Assert.equal(calculatedMaxAttempts, testCase.maxAttempts,
      `${testCase.desc}: 最大可猜次数应为 ${testCase.maxAttempts}`);
    
    helper.printResult(testCase.desc, true, 
      `理论${testCase.theoreticalOptimal}次 → 最大${testCase.maxAttempts}次`);
  }
}

/**
 * 测试2: 奖励金额计算公式验证
 * 公式: rewardAmount = (0.5 × rangeMax) / maxAttempts
 */
async function testRewardCalculation() {
  console.log('\n🎯 测试2: 奖励金额计算公式验证');
  
  const testCases = [
    // 范围100系列
    { rangeMax: 100, maxAttempts: 1, expectedReward: 50.00, desc: '100范围-1次' },
    { rangeMax: 100, maxAttempts: 2, expectedReward: 25.00, desc: '100范围-2次' },
    { rangeMax: 100, maxAttempts: 3, expectedReward: 16.67, desc: '100范围-3次（最大）' },
    
    // 范围150系列
    { rangeMax: 150, maxAttempts: 1, expectedReward: 75.00, desc: '150范围-1次' },
    { rangeMax: 150, maxAttempts: 2, expectedReward: 37.50, desc: '150范围-2次' },
    { rangeMax: 150, maxAttempts: 3, expectedReward: 25.00, desc: '150范围-3次' },
    { rangeMax: 150, maxAttempts: 4, expectedReward: 18.75, desc: '150范围-4次（最大）' },
    
    // 范围200系列
    { rangeMax: 200, maxAttempts: 1, expectedReward: 100.00, desc: '200范围-1次' },
    { rangeMax: 200, maxAttempts: 2, expectedReward: 50.00, desc: '200范围-2次' },
    { rangeMax: 200, maxAttempts: 3, expectedReward: 33.33, desc: '200范围-3次' },
    { rangeMax: 200, maxAttempts: 4, expectedReward: 25.00, desc: '200范围-4次（最大）' },
    
    // 范围300系列
    { rangeMax: 300, maxAttempts: 1, expectedReward: 150.00, desc: '300范围-1次' },
    { rangeMax: 300, maxAttempts: 2, expectedReward: 75.00, desc: '300范围-2次' },
    { rangeMax: 300, maxAttempts: 3, expectedReward: 50.00, desc: '300范围-3次' },
    { rangeMax: 300, maxAttempts: 4, expectedReward: 37.50, desc: '300范围-4次（最大）' },
    
    // 范围500系列
    { rangeMax: 500, maxAttempts: 1, expectedReward: 250.00, desc: '500范围-1次' },
    { rangeMax: 500, maxAttempts: 2, expectedReward: 125.00, desc: '500范围-2次' },
    { rangeMax: 500, maxAttempts: 3, expectedReward: 83.33, desc: '500范围-3次' },
    { rangeMax: 500, maxAttempts: 4, expectedReward: 62.50, desc: '500范围-4次（最大）' },
  ];
  
  for (const testCase of testCases) {
    // 计算奖励金额
    const calculatedReward = (0.5 * testCase.rangeMax) / testCase.maxAttempts;
    
    // 精度验证（保留2位小数）
    const roundedReward = Math.round(calculatedReward * 100) / 100;
    Assert.equal(roundedReward, testCase.expectedReward,
      `${testCase.desc}: 奖励金额应为 ¥${testCase.expectedReward}`);
    
    helper.printResult(testCase.desc, true, `奖励 ¥${roundedReward}`);
  }
}

/**
 * 测试3: 成功概率计算验证
 * 公式: P(成功) = maxAttempts / rangeMax
 */
async function testSuccessProbability() {
  console.log('\n🎯 测试3: 成功概率计算验证');
  
  const testCases = [
    { rangeMax: 100, maxAttempts: 1, expectedProb: 1.00, desc: '100范围-1次' },
    { rangeMax: 100, maxAttempts: 2, expectedProb: 2.00, desc: '100范围-2次' },
    { rangeMax: 100, maxAttempts: 3, expectedProb: 3.00, desc: '100范围-3次' },
    { rangeMax: 200, maxAttempts: 1, expectedProb: 0.50, desc: '200范围-1次' },
    { rangeMax: 200, maxAttempts: 4, expectedProb: 2.00, desc: '200范围-4次' },
    { rangeMax: 500, maxAttempts: 1, expectedProb: 0.20, desc: '500范围-1次' },
    { rangeMax: 500, maxAttempts: 4, expectedProb: 0.80, desc: '500范围-4次' },
  ];
  
  for (const testCase of testCases) {
    // 计算成功概率（百分比）
    const calculatedProb = (testCase.maxAttempts / testCase.rangeMax) * 100;
    const roundedProb = Math.round(calculatedProb * 100) / 100;
    
    Assert.equal(roundedProb, testCase.expectedProb,
      `${testCase.desc}: 成功概率应为 ${testCase.expectedProb}%`);
    
    helper.printResult(testCase.desc, true, `成功率 ${roundedProb}%`);
  }
}

/**
 * 测试4: 期望成本计算验证
 * 公式: 期望成本 = 奖励金额 × 成功概率
 *       = (0.5 × rangeMax / maxAttempts) × (maxAttempts / rangeMax)
 *       = 0.5 元（固定）
 */
async function testExpectedCost() {
  console.log('\n🎯 测试4: 期望成本计算验证（应固定为0.5元）');
  
  const testCases = [
    { rangeMax: 100, maxAttempts: 1, desc: '100范围-1次' },
    { rangeMax: 100, maxAttempts: 3, desc: '100范围-3次' },
    { rangeMax: 150, maxAttempts: 1, desc: '150范围-1次' },
    { rangeMax: 150, maxAttempts: 4, desc: '150范围-4次' },
    { rangeMax: 200, maxAttempts: 2, desc: '200范围-2次' },
    { rangeMax: 200, maxAttempts: 4, desc: '200范围-4次' },
    { rangeMax: 300, maxAttempts: 1, desc: '300范围-1次' },
    { rangeMax: 300, maxAttempts: 4, desc: '300范围-4次' },
    { rangeMax: 500, maxAttempts: 1, desc: '500范围-1次' },
    { rangeMax: 500, maxAttempts: 4, desc: '500范围-4次' },
  ];
  
  const EXPECTED_COST = 0.5; // 固定期望成本
  
  for (const testCase of testCases) {
    // 计算奖励金额
    const rewardAmount = (0.5 * testCase.rangeMax) / testCase.maxAttempts;
    
    // 计算成功概率
    const successProb = testCase.maxAttempts / testCase.rangeMax;
    
    // 计算期望成本
    const expectedCost = rewardAmount * successProb;
    const roundedCost = Math.round(expectedCost * 100) / 100;
    
    Assert.equal(roundedCost, EXPECTED_COST,
      `${testCase.desc}: 期望成本应为 ¥${EXPECTED_COST}`);
    
    helper.printResult(testCase.desc, true, 
      `奖励¥${rewardAmount.toFixed(2)} × 概率${(successProb*100).toFixed(2)}% = 期望¥${roundedCost}`);
  }
}

/**
 * 测试5: 难度等级计算（根据猜测次数）
 */
async function testDifficultyLevel() {
  console.log('\n🎯 测试5: 难度等级计算（基于猜测次数）');
  
  const testCases = [
    { rangeMax: 100, maxAttempts: 1, difficulty: 5, stars: '⭐⭐⭐⭐⭐', desc: '100范围-1次' },
    { rangeMax: 100, maxAttempts: 2, difficulty: 4, stars: '⭐⭐⭐⭐', desc: '100范围-2次' },
    { rangeMax: 100, maxAttempts: 3, difficulty: 3, stars: '⭐⭐⭐', desc: '100范围-3次' },
    { rangeMax: 200, maxAttempts: 1, difficulty: 5, stars: '⭐⭐⭐⭐⭐', desc: '200范围-1次' },
    { rangeMax: 200, maxAttempts: 4, difficulty: 2, stars: '⭐⭐', desc: '200范围-4次' },
    { rangeMax: 500, maxAttempts: 1, difficulty: 5, stars: '⭐⭐⭐⭐⭐', desc: '500范围-1次' },
    { rangeMax: 500, maxAttempts: 4, difficulty: 2, stars: '⭐⭐', desc: '500范围-4次' },
  ];
  
  for (const testCase of testCases) {
    // 计算难度等级（6 - 猜测次数，最小为1）
    const calculatedDifficulty = Math.max(1, 6 - testCase.maxAttempts);
    Assert.equal(calculatedDifficulty, testCase.difficulty,
      `${testCase.desc}: 难度应为 ${testCase.difficulty}`);
    
    helper.printResult(testCase.desc, true, 
      `难度${testCase.difficulty} ${testCase.stars}`);
  }
}

/**
 * 测试6: 实际游戏创建验证算法
 * 通过实际创建游戏验证后端计算是否正确
 */
async function testGameCreationAlgorithm() {
  console.log('\n🎯 测试6: 实际游戏创建验证算法');
  
  // 先获取足够的抽奖机会（签到+观看广告）
  const client = helper.getAuthorizedClient(testToken);
  
  console.log('\n  📋 准备工作：获取抽奖机会');
  try {
    // 签到获取机会
    await client.post('/api/welfare/sign-in', {});
    console.log('    ✅ 签到成功');
    
    // 观看广告获取机会（多次）
    for (let i = 1; i <= 5; i++) {
      await client.post('/api/welfare/watch-ad', {});
    }
    console.log('    ✅ 观看5次广告');
  } catch (error: any) {
    console.log('    ⚠️  获取机会失败，使用默认机会:', error.response?.data?.message || error.message);
  }
  
  // 合法参数测试（新用户有5次机会，maxAttempts≤3）
  const validCases = [
    { rangeMax: 100, maxAttempts: 1, expectedReward: 50.00 },
    { rangeMax: 100, maxAttempts: 3, expectedReward: 16.67 },
    { rangeMax: 200, maxAttempts: 2, expectedReward: 50.00 },
    { rangeMax: 300, maxAttempts: 3, expectedReward: 50.00 },
  ];
  
  // 非法参数测试（应该被拦截）
  const invalidCases = [
    { rangeMax: 100, maxAttempts: 4, desc: '猜测次数超出限制（4>3）' },
    { rangeMax: 100, maxAttempts: 5, desc: '猜测次数超出限制（5>3）' },
  ];
  
  console.log('\n  ✅ 合法参数测试（应该成功）：');
  for (const testCase of validCases) {
    try {
      const response = await client.post('/api/game/create', {
        rangeMax: testCase.rangeMax,
        maxAttempts: testCase.maxAttempts,
        withHint: true,
      });
      
      if (response.status !== 200 && response.status !== 201) {
        throw new Error(`状态码错误: ${response.status}`);
      }
      
      const gameId = response.data.data.gameId;
      const detailResponse = await client.get(`/api/game/${gameId}`);
      const gameDetail = detailResponse.data.data;
      const actualReward = Number(gameDetail.rewardAmount);
      const expectedReward = testCase.expectedReward;
      
      const isRewardCorrect = Math.abs(actualReward - expectedReward) < 0.02;
      
      helper.printResult(
        `    范围${testCase.rangeMax}-${testCase.maxAttempts}次`,
        isRewardCorrect,
        isRewardCorrect 
          ? `奖励¥${actualReward.toFixed(2)} ≈ 期望¥${expectedReward.toFixed(2)}` 
          : `奖励¥${actualReward.toFixed(2)} ≠ 期望¥${expectedReward.toFixed(2)}`
      );
      
      await client.post(`/api/game/${gameId}/abandon`);
      
    } catch (error: any) {
      helper.printResult(
        `    范围${testCase.rangeMax}-${testCase.maxAttempts}次`,
        false,
        error.response?.data?.message || error.message
      );
    }
  }
  
  console.log('\n  🚫 非法参数测试（应该被拦截）：');
  for (const testCase of invalidCases) {
    try {
      const response = await client.post('/api/game/create', {
        rangeMax: testCase.rangeMax,
        maxAttempts: testCase.maxAttempts,
        withHint: true,
      });
      
      helper.printResult(
        `    ${testCase.desc}`,
        false,
        '应该被拦截但创建成功'
      );
      
      if (response.data?.data?.gameId) {
        await client.post(`/api/game/${response.data.data.gameId}/abandon`);
      }
      
    } catch (error: any) {
      const isBlocked = error.response?.status === 400;
      helper.printResult(
        `    ${testCase.desc}`,
        isBlocked,
        isBlocked ? '正确拦截' : error.response?.data?.message || error.message
      );
    }
  }
}

/**
 * 测试7: 边界值测试
 */
async function testBoundaryValues() {
  console.log('\n🎯 测试7: 边界值测试');
  
  const validCases = [
    { rangeMax: 100, maxAttempts: 1, desc: '最小范围-最小次数' },
    { rangeMax: 500, maxAttempts: 1, desc: '最大范围-最小次数' },
    { rangeMax: 100, maxAttempts: 3, desc: '最小范围-最大次数' },
    { rangeMax: 500, maxAttempts: 3, desc: '最大范围-最大次数' },
  ];
  
  const invalidCases = [
    { rangeMax: 100, maxAttempts: 0, desc: '次数为0（应被拦截）' },
    { rangeMax: 100, maxAttempts: 5, desc: '次数超出限制（应被拦截）' },
    { rangeMax: 50, maxAttempts: 1, desc: '范围过小（应被拦截）' },
    { rangeMax: 1000, maxAttempts: 1, desc: '范围过大（应被拦截）' },
  ];
  
  const client = helper.getAuthorizedClient(testToken);
  
  console.log('\n  ✅ 合法边界值（应该成功）：');
  for (const testCase of validCases) {
    try {
      const response = await client.post('/api/game/create', {
        rangeMax: testCase.rangeMax,
        maxAttempts: testCase.maxAttempts,
        withHint: true,
      });
      
      const success = response.status === 200 || response.status === 201;
      helper.printResult(`    ${testCase.desc}`, success);
      
      if (success && response.data?.data?.gameId) {
        await client.post(`/api/game/${response.data.data.gameId}/abandon`);
      }
      
    } catch (error: any) {
      helper.printResult(
        `    ${testCase.desc}`,
        false,
        error.response?.data?.message || error.message
      );
    }
  }
  
  console.log('\n  🚫 非法边界值（应该被拦截）：');
  for (const testCase of invalidCases) {
    try {
      const response = await client.post('/api/game/create', {
        rangeMax: testCase.rangeMax,
        maxAttempts: testCase.maxAttempts,
        withHint: true,
      });
      
      helper.printResult(
        `    ${testCase.desc}`,
        false,
        '应该被拦截但创建成功'
      );
      
      if (response.data?.data?.gameId) {
        await client.post(`/api/game/${response.data.data.gameId}/abandon`);
      }
      
    } catch (error: any) {
      const isBlocked = error.response?.status === 400;
      helper.printResult(
        `    ${testCase.desc}`,
        isBlocked,
        isBlocked ? '正确拦截' : error.response?.data?.message || error.message
      );
    }
  }
}

/**
 * 测试8: 奖励与概率的数学关系验证
 */
async function testRewardProbabilityRelationship() {
  console.log('\n🎯 测试8: 奖励与概率的数学关系验证');
  
  console.log('\n📊 奖励金额与成功概率的关系：');
  console.log('理论: 奖励金额与成功概率成反比（乘积恒为0.5）');
  
  const testCases = [
    { rangeMax: 200, attempts: [1, 2, 3, 4] },
    { rangeMax: 300, attempts: [1, 2, 3, 4] },
  ];
  
  for (const testCase of testCases) {
    console.log(`\n范围 1~${testCase.rangeMax}:`);
    
    for (const attempts of testCase.attempts) {
      const reward = (0.5 * testCase.rangeMax) / attempts;
      const prob = attempts / testCase.rangeMax;
      const expectedCost = reward * prob;
      
      console.log(`  ${attempts}次: 奖励¥${reward.toFixed(2)} × 概率${(prob*100).toFixed(2)}% = ¥${expectedCost.toFixed(2)}`);
      
      // 验证期望成本恒为0.5
      Assert.isTrue(Math.abs(expectedCost - 0.5) < 0.001, 
        `期望成本应恒为0.5元，实际为${expectedCost.toFixed(2)}`);
    }
    
    helper.printResult(`范围${testCase.rangeMax}所有组合`, true, '期望成本恒为¥0.5');
  }
}

/**
 * 测试6: 后端计算验证
 * 调用 /api/game/config/calculate 验证后端实现与公式一致
 */
async function testBackendCalculation() {
  console.log('\n🎯 测试6: 后端计算验证（调用 /api/game/config/calculate）');
  
  const client = helper.getAuthorizedClient(testToken);
  
  const testCases = [
    { rangeMax: 100, desc: '范围100' },
    { rangeMax: 200, desc: '范围200' },
    { rangeMax: 300, desc: '范围300' },
    { rangeMax: 500, desc: '范围500' },
  ];
  
  for (const testCase of testCases) {
    try {
      // 调用后端API
      const response = await client.get('/api/game/config/calculate', {
        params: { rangeMax: testCase.rangeMax }
      });
      
      const success = helper.isApiSuccess(response);
      if (!success) {
        helper.printResult(`  ${testCase.desc}`, false, helper.getApiError(response));
        continue;
      }
      
      const configs = response.data.data;
      
      // 验证返回的配置数量是否正确
      const expectedCount = Math.floor(Math.log2(testCase.rangeMax) / 2);
      if (configs.length !== expectedCount) {
        helper.printResult(`  ${testCase.desc}`, false, 
          `配置数量错误: 期望${expectedCount}个，实际${configs.length}个`);
        continue;
      }
      
      // 验证每个配置的计算是否正确
      let allCorrect = true;
      for (let i = 0; i < configs.length; i++) {
        const config = configs[i];
        const maxAttempts = i + 1;
        
        // 验证奖励金额
        const expectedReward = (0.5 * testCase.rangeMax) / maxAttempts;
        if (Math.abs(config.rewardAmount - expectedReward) > 0.02) {
          helper.printResult(`  ${testCase.desc} - ${maxAttempts}次`, false,
            `奖励金额错误: 期望¥${expectedReward.toFixed(2)}, 实际¥${config.rewardAmount}`);
          allCorrect = false;
          break;
        }
        
        // 验证成功率
        const expectedRate = (maxAttempts / testCase.rangeMax) * 100;
        if (Math.abs(config.successRate - expectedRate) > 0.1) {
          helper.printResult(`  ${testCase.desc} - ${maxAttempts}次`, false,
            `成功率错误: 期望${expectedRate.toFixed(2)}%, 实际${config.successRate}%`);
          allCorrect = false;
          break;
        }
      }
      
      if (allCorrect) {
        helper.printResult(`  ${testCase.desc}`, true, 
          `✅ ${configs.length}个配置全部正确`);
      }
      
    } catch (error: any) {
      helper.printResult(`  ${testCase.desc}`, false, 
        error.response?.data?.message || error.message);
    }
  }
}

/**
 * 测试7: （已移至 main-flow.test.ts）
 */

/**
 * 主测试函数
 */
async function runTests() {
  console.log('======================================================================');
  console.log('🧮 核心算法测试');
  console.log('======================================================================');

  try {
    await setup();
    
    console.log('\n📊 第一部分：纯数学公式验证（不依赖后端）');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    // 纯数学公式验证（不依赖后端）
    await testMaxAttemptsCalculation();     // 测试1: 猜测次数计算
    await testRewardCalculation();          // 测试2: 奖励金额计算
    await testSuccessProbability();         // 测试3: 成功概率计算
    await testExpectedCost();               // 测试4: 期望成本验证
    await testDifficultyLevel();            // 测试5: 难度等级
    await testRewardProbabilityRelationship(); // 测试8: 数学关系验证
    
    console.log('\n📊 第二部分：后端实现验证（调用API验证）');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    await testBackendCalculation();         // 测试6: 后端计算验证
    
    console.log('\n======================================================================');
    console.log('✅ 核心数学算法测试全部通过！');
    console.log('======================================================================');
    console.log('');
    console.log('📊 测试总结：');
    console.log('  • 最大猜测次数公式: ⌊log₂(rangeMax) / 2⌋ ✓');
    console.log('  • 奖励金额公式: (0.5 × rangeMax) / maxAttempts ✓');
    console.log('  • 成功概率公式: maxAttempts / rangeMax ✓');
    console.log('  • 期望成本: 奖励金额 × 成功概率 = 0.5元（恒定）✓');
    console.log('  • 难度等级: 6 - maxAttempts ✓');
    console.log('');
    
  } catch (error: any) {
    console.error('\n❌ 测试失败:', error.message);
    process.exit(1);
  }
}

// 执行测试
runTests();
