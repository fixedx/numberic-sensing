import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WelfareController } from './welfare.controller';
import { WelfareService } from './welfare.service';
import { SignInRecordEntity } from './entities/sign-in-record.entity';
import { AdRewardRecordEntity } from './entities/ad-reward-record.entity';
import { SignInRecordRepository } from './repositories/sign-in-record.repository';
import { AdRewardRecordRepository } from './repositories/ad-reward-record.repository';
import { GameModule } from '@/modules/game/game.module';
import { UserContextService } from '@/common/services/user-context.service';
import { SystemConfigModule } from '@/modules/system-config/system-config.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([SignInRecordEntity, AdRewardRecordEntity]),
    GameModule,
    SystemConfigModule,
  ],
  controllers: [WelfareController],
  providers: [
    WelfareService,
    SignInRecordRepository,
    AdRewardRecordRepository,
    UserContextService,
  ],
  exports: [WelfareService],
})
export class WelfareModule {}
