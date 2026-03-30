/**
 * 所有测试的入口文件
 * 
 * 测试分类：
 * 1. 主流程测试 - 完整业务流程集成测试（包含所有边界和异常测试）
 * 2. 算法测试 - 核心算法验证
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);

// 测试文件配置
const testSuites = {
  // 主流程集成测试（包含所有业务测试）
  mainFlow: [
    'main-flow.test.ts',      // 🚀 主流程：注册→签到→广告→游戏→兑换→分享→提现
  ],
  
  // 核心算法测试（必须运行）
  algorithm: [
    'algorithm.test.ts',      // 游戏算法、奖励计算
  ],
};

async function runTest(testFile: string): Promise<boolean> {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`Running: ${testFile}`);
  console.log('='.repeat(70));

  try {
    const testPath = path.join(__dirname, testFile);
    const { stdout, stderr } = await execAsync(`npx ts-node ${testPath}`);

    if (stdout) console.log(stdout);
    if (stderr) console.error(stderr);

    return true;
  } catch (error: any) {
    console.error(`❌ ${testFile} failed:`, error.message);
    if (error.stdout) console.log(error.stdout);
    if (error.stderr) console.error(error.stderr);
    return false;
  }
}

async function runAllTests() {
  console.log('\n' + '='.repeat(70));
  console.log('🚀 开始运行所有测试');
  console.log('='.repeat(70));
  console.log('\n测试套件说明:');
  console.log('  1️⃣  主流程测试 - 完整业务流程（包含所有边界和异常测试）');
  console.log('  2️⃣  算法测试 - 核心算法验证（必须运行）');
  console.log('');

  const results: { suite: string; test: string; passed: boolean }[] = [];

  // 运行主流程测试
  console.log('\n📋 主流程测试');
  console.log('-'.repeat(70));
  for (const testFile of testSuites.mainFlow) {
    const passed = await runTest(testFile);
    results.push({ suite: '主流程', test: testFile, passed });
  }

  // 运行算法测试
  console.log('\n🧮 算法测试');
  console.log('-'.repeat(70));
  for (const testFile of testSuites.algorithm) {
    const passed = await runTest(testFile);
    results.push({ suite: '算法', test: testFile, passed });
  }

  console.log('\n' + '='.repeat(70));
  console.log('📊 测试结果汇总');
  console.log('='.repeat(70));

  // 按套件分组显示
  const suites = ['主流程', '算法'];
  suites.forEach(suite => {
    const suiteResults = results.filter(r => r.suite === suite);
    if (suiteResults.length > 0) {
      console.log(`\n${suite}测试:`);
      suiteResults.forEach((result) => {
        const status = result.passed ? '✅ PASS' : '❌ FAIL';
        console.log(`  ${status}: ${result.test}`);
      });
    }
  });

  const passedCount = results.filter((r) => r.passed).length;
  const totalCount = results.length;

  console.log('\n' + '='.repeat(70));
  console.log(`总计: ${passedCount}/${totalCount} 测试通过`);
  console.log('='.repeat(70));

  if (passedCount === totalCount) {
    console.log('\n🎉 所有测试通过！');
    process.exit(0);
  } else {
    console.log('\n❌ 部分测试失败');
    process.exit(1);
  }
}

runAllTests();
