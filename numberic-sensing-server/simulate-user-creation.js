const axios = require('axios');

async function simulateUserCreation() {
  const { DataSource } = require('typeorm');
  const ds = new DataSource({
    type: 'postgres',
    host: 'localhost',
    port: 5432,
    username: 'postgres',
    password: 'fldfgood',
    database: 'luckyer-number-guessing-game'
  });
  
  await ds.initialize();
  
  // 1. 获取配置
  const configResult = await ds.query("SELECT config_value FROM system_config WHERE config_key = 'first_login_reward'");
  const config = configResult[0].config_value;
  console.log('1. 配置中的chances:', config.chances);
  
  // 2. 创建新用户
  const nickname = '直接测试用户_' + Date.now();
  const openid = 'direct_test_' + Date.now();
  
  const userResult = await ds.query(
    `INSERT INTO users (openid, nickname, last_login_at) VALUES ($1, $2, $3) RETURNING id`,
    [openid, nickname, new Date()]
  );
  const userId = userResult[0].id;
  console.log('2. 创建用户ID:', userId);
  
  // 3. 模拟发放首次登录奖励
  const rewardChances = config.chances || 5;
  console.log('3. 准备发放机会数:', rewardChances);
  
  // 4. 调用 increaseChances（模拟）
  // 先查找或创建记录
  let chancesRecord = await ds.query(
    'SELECT * FROM user_lottery_chances WHERE user_id = $1',
    [userId]
  );
  
  if (chancesRecord.length === 0) {
    // 创建新记录
    await ds.query(
      `INSERT INTO user_lottery_chances (user_id, chances, total_earned, daily_earned, last_earned_at) 
       VALUES ($1, 0, 0, 0, $2)`,
      [userId, new Date()]
    );
    chancesRecord = await ds.query(
      'SELECT * FROM user_lottery_chances WHERE user_id = $1',
      [userId]
    );
  }
  
  console.log('4. 发放前的机会记录:', chancesRecord[0]);
  
  // 5. 增加机会
  await ds.query(
    `UPDATE user_lottery_chances 
     SET chances = chances + $1,
         total_earned = total_earned + $1,
         daily_earned = daily_earned + $1,
         last_earned_at = $2
     WHERE user_id = $3`,
    [rewardChances, new Date(), userId]
  );
  
  // 6. 查询最终结果
  const finalRecord = await ds.query(
    'SELECT * FROM user_lottery_chances WHERE user_id = $1',
    [userId]
  );
  
  console.log('5. 发放后的机会记录:', finalRecord[0]);
  console.log('\n========================================');
  console.log('直接模拟结果:');
  console.log(`期望: ${rewardChances}次`);
  console.log(`实际: ${finalRecord[0].total_earned}次`);
  console.log(`结果: ${finalRecord[0].total_earned === rewardChances ? '✅ 正确' : '❌ 错误'}`);
  
  await ds.destroy();
}

simulateUserCreation().catch(console.error);
