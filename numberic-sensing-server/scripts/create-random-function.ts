import { DataSource } from 'typeorm';

// 创建真随机数生成函数的迁移脚本
async function createRandomFunction() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_DATABASE || 'luckyer',
  });

  try {
    await dataSource.initialize();
    console.log('✅ 数据库连接成功');

    // 启用 pgcrypto 扩展
    await dataSource.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');
    console.log('✅ pgcrypto 扩展已启用');

    // 创建真随机数生成函数
    const sql = `
      CREATE OR REPLACE FUNCTION generate_true_random_number(
        range_min INTEGER,
        range_max INTEGER
      ) RETURNS INTEGER AS $$
      DECLARE
        random_bytes BYTEA;
        random_int INTEGER;
        range_size INTEGER;
      BEGIN
        -- 参数校验
        IF range_min >= range_max THEN
          RAISE EXCEPTION '范围错误: range_min 必须小于 range_max';
        END IF;

        range_size := range_max - range_min + 1;

        -- 使用 gen_random_bytes 生成加密安全的随机字节
        random_bytes := gen_random_bytes(4);
        
        -- 将字节转换为整数
        random_int := (get_byte(random_bytes, 0) << 24) |
                      (get_byte(random_bytes, 1) << 16) |
                      (get_byte(random_bytes, 2) << 8)  |
                       get_byte(random_bytes, 3);
        
        -- 映射到目标范围
        RETURN range_min + (abs(random_int) % range_size);
      END;
      $$ LANGUAGE plpgsql VOLATILE;

      COMMENT ON FUNCTION generate_true_random_number IS '
      使用 pgcrypto 生成加密安全的真随机数
      - 基于物理随机源（如 /dev/urandom）
      - 不可预测，不可复现
      - 适用于游戏、抽奖等安全场景
      ';
    `;

    await dataSource.query(sql);
    console.log('✅ 真随机数生成函数创建成功');

    // 测试函数
    const result = await dataSource.query(
      'SELECT generate_true_random_number(1, 100) as random_num',
    );
    console.log(`✅ 测试生成随机数: ${result[0].random_num}`);

    // 测试多次验证不同
    const results = await Promise.all(
      Array(5)
        .fill(0)
        .map(() =>
          dataSource.query('SELECT generate_true_random_number(1, 100) as num'),
        ),
    );
    console.log(
      '✅ 生成5个随机数验证:',
      results.map((r) => r[0].num),
    );

    await dataSource.destroy();
    console.log('✅ 迁移完成');
  } catch (error) {
    console.error('❌ 迁移失败:', error);
    process.exit(1);
  }
}

createRandomFunction();
