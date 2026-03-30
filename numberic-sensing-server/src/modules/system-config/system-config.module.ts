import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SystemConfigController } from './system-config.controller';
import { PublicSystemConfigController } from './public-system-config.controller';
import { SystemConfigService } from './services/system-config.service';
import { SystemConfigRepository } from './repositories/system-config.repository';
import { SystemConfigEntity } from './entities/system-config.entity';
import { UserContextService } from '@/common/services/user-context.service';
import { AdminGuard } from '@/common/guards/admin.guard';

@Module({
  imports: [TypeOrmModule.forFeature([SystemConfigEntity])],
  controllers: [SystemConfigController, PublicSystemConfigController],
  providers: [
    SystemConfigService,
    SystemConfigRepository,
    UserContextService,
    AdminGuard,
  ],
  exports: [SystemConfigService],
})
export class SystemConfigModule {}
