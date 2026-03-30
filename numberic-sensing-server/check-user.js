const { DataSource } = require('typeorm');

const ds = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'postgres',
  password: 'fldfgood',
  database: 'luckyer-number-guessing-game'
});

async function checkUser() {
  await ds.initialize();
  
  const userId = '270456525242241024';
  console.log('========================================');
  console.log('检查用户ID:', userId);
  console.log('========================================\n');
  
  // 用户基本信息
  const user = await ds.query('SELECT nickname, created_at FROM users WHERE id = $1', [userId]);
  console.log('1. 用户信息:');
  console.log(user[0]);
  console.log('');
  
  // 机会记录
  const chances = await ds.query('SELECT chances, total_earned, total_used, daily_earned FROM user_lottery_chances WHERE user_id = $1', [userId]);
  console.log('2. 机会统计:');
  console.log(chances[0]);
  console.log('');
  
  // 签到记录
  const sign = await ds.query('SELECT sign_date, lottery_chance_reward, fragment_reward FROM sign_in_records WHERE user_id = $1', [userId]);
  console.log('3. 签到记录:');
  console.log(sign);
  console.log('');
  
  // 广告记录
  const ad = await ds.query('SELECT watch_date, daily_count FROM ad_reward_records WHERE user_id = $1', [userId]);
  console.log('4. 广告记录:');
  console.log(ad);
  console.log('');
  
  // 邀请关系
  const invite = await ds.query('SELECT * FROM invite_relations WHERE invitee_id = $1 OR inviter_id = $1', [userId]);
  console.log('5. 邀请关系:');
  console.log(invite);
  console.log('');
  
  // 分析
  console.log('========================================');
  console.log('分析:');
  console.log('========================================');
  console.log(`总获得机会: ${chances[0].total_earned}`);
  console.log(`首次登录奖励配置: 5次`);
  console.log(`签到奖励: ${sign.reduce((sum, s) => sum + (s.lottery_chance_reward || 0), 0)}次`);
  console.log(`广告奖励: ${ad.reduce((sum, a) => sum + a.daily_count, 0)}次`);
  console.log(`邀请奖励: ?`);
  console.log(`\n差异: ${chances[0].total_earned} - 5 (首次) - ${sign.reduce((sum, s) => sum + (s.lottery_chance_reward || 0), 0)} (签到) - ${ad.reduce((sum, a) => sum + a.daily_count, 0)} (广告) = ${chances[0].total_earned - 5 - sign.reduce((sum, s) => sum + (s.lottery_chance_reward || 0), 0) - ad.reduce((sum, a) => sum + a.daily_count, 0)}`);
  
  await ds.destroy();
}

checkUser().catch(console.error);
