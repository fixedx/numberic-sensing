import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShareController } from './share.controller';
import { ShareService } from './services/share.service';
import { WechatService } from './services/wechat.service';
import { ShareRecordRepository } from './repositories/share-record.repository';
import { InviteRelationRepository } from './repositories/invite-relation.repository';
import { ShareRecordEntity } from './entities/share-record.entity';
import { InviteRelationEntity } from './entities/invite-relation.entity';
import { UserEntity } from '../auth/entities/user.entity';
import { UserContextService } from '@/common/services/user-context.service';
import { SystemConfigModule } from '@/modules/system-config/system-config.module';
import { UserLotteryChancesEntity } from '@/modules/game/entities/user-lottery-chances.entity';
import { UserFragmentsEntity } from '@/modules/game/entities/user-fragments.entity';
import { UserLotteryChancesRepository } from '@/modules/game/repositories/user-lottery-chances.repository';
import { UserFragmentsRepository } from '@/modules/game/repositories/user-fragments.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ShareRecordEntity,
      InviteRelationEntity,
      UserEntity,
      UserLotteryChancesEntity,
      UserFragmentsEntity,
    ]),
    SystemConfigModule,
  ],
  controllers: [ShareController],
  providers: [
    ShareService,
    WechatService,
    ShareRecordRepository,
    InviteRelationRepository,
    UserContextService,
    UserLotteryChancesRepository,
    UserFragmentsRepository,
  ],
  exports: [ShareService],
})
export class ShareModule {}
