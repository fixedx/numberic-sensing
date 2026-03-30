import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { SystemConfigService } from '../src/modules/system-config/services/system-config.service';

/**
 * 初始化系统配置脚本
 */
async function initSystemConfigs() {
  console.log('开始初始化系统配置...\n');

  const app = await NestFactory.createApplicationContext(AppModule);
  const systemConfigService = app.get(SystemConfigService);

  try {
    // 系统配置会在 SystemConfigService 构造函数中自动初始化
    // 这里我们等待一下确保初始化完成
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // 读取并显示所有配置
    const configs = await systemConfigService.getAllConfigs();
    
    console.log('✅ 系统配置初始化完成！');
    console.log(`\n共初始化 ${configs.length} 个配置：\n`);
    
    configs.forEach((config, index) => {
      console.log(`${index + 1}. ${config.configName} (${config.configKey})`);
      console.log(`   分类: ${config.category || '无'}`);
      console.log(`   描述: ${config.description}`);
      console.log(`   配置值:`, JSON.stringify(config.configValue, null, 2));
      console.log('');
    });

  } catch (error) {
    console.error('❌ 初始化失败:', error.message);
  } finally {
    await app.close();
  }
}

// 运行初始化
initSystemConfigs().catch(console.error);
