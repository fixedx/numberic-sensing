const axios = require('axios');

async function testNewUserLogin() {
  console.log('========================================');
  console.log('测试新用户登录和奖励发放');
  console.log('========================================\n');
  
  try {
    // 创建新用户
    const response = await axios.post('http://localhost:3000/api/auth/wechat-login', {
      code: 'the code is a mock one',
      nickname: '调试测试用户_' + Date.now(),
      avatar: 'https://example.com/avatar.png',
      gender: '1',
      country: '中国',
      province: '广东',
      city: '深圳'
    });
    
    console.log('登录响应:', response.status);
    const userId = response.data.data.userInfo.id;
    console.log('用户ID:', userId);
    console.log('');
    
    // 等待一秒让数据写入完成
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // 查询数据库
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
    
    const chances = await ds.query(
      'SELECT chances, total_earned, daily_earned FROM user_lottery_chances WHERE user_id = $1',
      [userId]
    );
    
    console.log('数据库中的机会记录:');
    console.log(chances[0]);
    console.log('');
    
    console.log('========================================');
    console.log('结果:');
    console.log('========================================');
    console.log(`期望获得: 5次机会`);
    console.log(`实际获得: ${chances[0].total_earned}次机会`);
    console.log(`差异: ${chances[0].total_earned - 5}次`);
    
    if (chances[0].total_earned !== 5) {
      console.log('\n❌ 首次登录奖励发放异常！');
    } else {
      console.log('\n✅ 首次登录奖励发放正确！');
    }
    
    await ds.destroy();
    
  } catch (error) {
    console.error('测试失败:', error.message);
    if (error.response) {
      console.error('响应数据:', error.response.data);
    }
  }
}

testNewUserLogin();
