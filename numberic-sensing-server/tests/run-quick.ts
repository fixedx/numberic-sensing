/**
 * 快速测试 - 只运行主流程和算法测试
 * 
 * 用途：上线前快速验证核心功能
 * 运行：npx ts-node tests/run-quick.ts
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);

// 快速测试文件（核心功能）
const quickTests = [
  'main-flow.test.ts',      // 主流程集成测试
  'algorithm.test.ts',      // 核心算法测试
];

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

async function runQuickTests() {
  console.log('\n' + '='.repeat(70));
  console.log('⚡ 快速测试 - 只运行主流程和算法测试');
  console.log('='.repeat(70));
  console.log('\n说明：此测试只验证核心功能，适合上线前快速检查');
  console.log('');

  const startTime = Date.now();
  const results: { test: string; passed: boolean }[] = [];

  for (const testFile of quickTests) {
    const passed = await runTest(testFile);
    results.push({ test: testFile, passed });
  }

  const endTime = Date.now();
  const duration = ((endTime - startTime) / 1000).toFixed(2);

  console.log('\n' + '='.repeat(70));
  console.log('📊 快速测试结果');
  console.log('='.repeat(70));

  results.forEach((result) => {
    const status = result.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status}: ${result.test}`);
  });

  const totalTests = results.length;
  const passedTests = results.filter((r) => r.passed).length;
  const failedTests = totalTests - passedTests;

  console.log('\n' + '-'.repeat(70));
  console.log(`总计: ${totalTests} 个测试`);
  console.log(`通过: ${passedTests} 个`);
  console.log(`失败: ${failedTests} 个`);
  console.log(`耗时: ${duration} 秒`);
  console.log('-'.repeat(70));

  if (failedTests > 0) {
    console.log('\n❌ 有测试失败，请检查错误信息');
    process.exit(1);
  } else {
    console.log('\n🎉 所有测试通过！可以安全上线');
    process.exit(0);
  }
}

runQuickTests().catch((error) => {
  console.error('测试运行失败:', error);
  process.exit(1);
});
