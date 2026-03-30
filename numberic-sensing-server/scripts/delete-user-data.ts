import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';

/**
 * 删除用户数据脚本
 * 用于删除某个用户在系统里所有表的所有数据
 *
 * 使用方法：
 *   npx ts-node -r tsconfig-paths/register scripts/delete-user-data.ts <userId>
 *   npx ts-node -r tsconfig-paths/register scripts/delete-user-data.ts <userId> --confirm
 *
 * 参数说明：
 *   <userId>    - 要删除的用户ID（必填）
 *   --confirm   - 确认删除（不加此参数时只做预览，不实际删除）
 */

// 定义需要清理的表及其用户关联字段
const TABLES_TO_CLEAN = [
  // 游戏猜测记录（通过 games 表间接关联用户，需要子查询）
  {
    table: 'game_records',
    userColumn: 'game_id',
    isSubQuery: true,
    subQuery: 'SELECT id FROM games WHERE created_by = $1',
    description: '游戏猜测记录',
  },

  // 游戏相关（使用 created_by 字段）
  { table: 'games', userColumn: 'created_by', description: '游戏记录' },

  // 资产相关
  { table: 'user_balance', userColumn: 'user_id', description: '用户余额' },
  { table: 'user_fragments', userColumn: 'user_id', description: '用户碎片' },
  {
    table: 'user_lottery_chances',
    userColumn: 'user_id',
    description: '用户抽奖机会',
  },

  // 提现相关
  { table: 'withdraw_records', userColumn: 'user_id', description: '提现记录' },

  // 任务相关
  {
    table: 'user_task_progress',
    userColumn: 'user_id',
    description: '用户任务进度',
  },

  // 福利相关
  { table: 'sign_in_records', userColumn: 'user_id', description: '签到记录' },
  {
    table: 'ad_reward_records',
    userColumn: 'user_id',
    description: '广告奖励记录',
  },

  // 分享相关
  { table: 'share_records', userColumn: 'user_id', description: '分享记录' },
  {
    table: 'invite_relations',
    userColumn: 'inviter_id',
    description: '邀请关系（作为邀请人）',
  },
  {
    table: 'invite_relations',
    userColumn: 'invitee_id',
    description: '邀请关系（作为被邀请人）',
  },

  // 用户表（最后删除）
  { table: 'users', userColumn: 'id', description: '用户信息' },
];

async function deleteUserData() {
  const args = process.argv.slice(2);
  const userId = args.find((arg) => !arg.startsWith('--'));
  const isConfirmed = args.includes('--confirm');

  if (!userId) {
    console.error('❌ 错误：请提供用户ID');
    console.log('\n使用方法：');
    console.log(
      '  npx ts-node -r tsconfig-paths/register scripts/delete-user-data.ts <userId>',
    );
    console.log(
      '  npx ts-node -r tsconfig-paths/register scripts/delete-user-data.ts <userId> --confirm',
    );
    console.log('\n示例：');
    console.log(
      '  npx ts-node -r tsconfig-paths/register scripts/delete-user-data.ts 1234567890123456',
    );
    console.log(
      '  npx ts-node -r tsconfig-paths/register scripts/delete-user-data.ts 1234567890123456 --confirm',
    );
    process.exit(1);
  }

  console.log('========================================');
  console.log('        删除用户数据脚本');
  console.log('========================================\n');
  console.log(`用户ID: ${userId}`);
  console.log(`模式: ${isConfirmed ? '🔴 实际删除' : '🟡 预览模式（不会删除数据）'}`);
  console.log('\n----------------------------------------\n');

  const app = await NestFactory.createApplicationContext(AppModule);
  const dataSource = app.get(DataSource);

  try {
    // 先检查用户是否存在
    const userResult = await dataSource.query(
      `SELECT id, nickname, openid, created_at FROM users WHERE id = $1`,
      [userId],
    );

    if (userResult.length === 0) {
      console.error(`❌ 错误：用户 ${userId} 不存在`);
      await app.close();
      process.exit(1);
    }

    const user = userResult[0];
    console.log('找到用户：');
    console.log(`  ID: ${user.id}`);
    console.log(`  昵称: ${user.nickname}`);
    console.log(`  OpenID: ${user.openid}`);
    console.log(`  注册时间: ${user.created_at}`);
    console.log('\n----------------------------------------\n');

    // 统计各表数据
    console.log('📊 数据统计：\n');
    const stats: { table: string; description: string; count: number }[] = [];

    for (const tableInfo of TABLES_TO_CLEAN) {
      try {
        let countQuery: string;
        if ((tableInfo as any).isSubQuery) {
          // 使用子查询
          countQuery = `SELECT COUNT(*) as count FROM ${tableInfo.table} WHERE ${tableInfo.userColumn} IN (${(tableInfo as any).subQuery})`;
        } else {
          countQuery = `SELECT COUNT(*) as count FROM ${tableInfo.table} WHERE ${tableInfo.userColumn} = $1`;
        }
        const countResult = await dataSource.query(countQuery, [userId]);
        const count = parseInt(countResult[0].count, 10);
        stats.push({
          table: tableInfo.table,
          description: tableInfo.description,
          count,
        });
        console.log(
          `  ${tableInfo.description} (${tableInfo.table}): ${count} 条`,
        );
      } catch (error: any) {
        console.log(
          `  ${tableInfo.description} (${tableInfo.table}): 查询失败 - ${error.message}`,
        );
      }
    }

    const totalCount = stats.reduce((sum, s) => sum + s.count, 0);
    console.log('\n----------------------------------------');
    console.log(`📊 总计: ${totalCount} 条数据`);
    console.log('----------------------------------------\n');

    if (totalCount === 0) {
      console.log('✅ 该用户没有任何数据需要删除');
      await app.close();
      process.exit(0);
    }

    if (!isConfirmed) {
      console.log('⚠️  这是预览模式，没有实际删除任何数据');
      console.log('\n如果确认要删除，请添加 --confirm 参数：');
      console.log(
        `  npx ts-node -r tsconfig-paths/register scripts/delete-user-data.ts ${userId} --confirm`,
      );
      await app.close();
      process.exit(0);
    }

    // 开始删除
    console.log('🔴 开始删除数据...\n');

    // 使用事务确保数据一致性
    await dataSource.transaction(async (manager) => {
      for (const tableInfo of TABLES_TO_CLEAN) {
        try {
          let deleteQuery: string;
          if ((tableInfo as any).isSubQuery) {
            // 使用子查询删除
            deleteQuery = `DELETE FROM ${tableInfo.table} WHERE ${tableInfo.userColumn} IN (${(tableInfo as any).subQuery})`;
          } else {
            deleteQuery = `DELETE FROM ${tableInfo.table} WHERE ${tableInfo.userColumn} = $1`;
          }
          const result = await manager.query(deleteQuery, [userId]);
          const deletedCount =
            result.rowCount !== undefined ? result.rowCount : result;
          console.log(
            `  ✅ ${tableInfo.description} (${tableInfo.table}): 删除了 ${deletedCount} 条`,
          );
        } catch (error: any) {
          console.log(
            `  ❌ ${tableInfo.description} (${tableInfo.table}): 删除失败 - ${error.message}`,
          );
          throw error; // 在事务中抛出错误会回滚
        }
      }
    });

    console.log('\n========================================');
    console.log('✅ 用户数据删除完成！');
    console.log('========================================\n');
  } catch (error: any) {
    console.error('\n❌ 删除过程中发生错误：', error.message);
    console.error('所有操作已回滚，没有数据被删除');
    process.exit(1);
  } finally {
    await app.close();
  }
}

deleteUserData().catch((error) => {
  console.error('脚本执行失败：', error);
  process.exit(1);
});
