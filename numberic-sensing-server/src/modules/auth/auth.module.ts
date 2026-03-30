import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UserEntity } from './entities/user.entity';
import { UserRepository } from './repositories/user.repository';
import { UserContextService } from '@/common/services/user-context.service';
import { UserLotteryChancesEntity } from '@/modules/game/entities/user-lottery-chances.entity';
import { UserLotteryChancesRepository } from '@/modules/game/repositories/user-lottery-chances.repository';
import { SystemConfigService } from '@/modules/system-config/services/system-config.service';
import { SystemConfigRepository } from '@/modules/system-config/repositories/system-config.repository';
import { SystemConfigEntity } from '@/modules/system-config/entities/system-config.entity';
import { ShareService } from '@/modules/share/services/share.service';
import { ShareRecordRepository } from '@/modules/share/repositories/share-record.repository';
import { ShareRecordEntity } from '@/modules/share/entities/share-record.entity';
import { UserFragmentsEntity } from '@/modules/game/entities/user-fragments.entity';
import { UserFragmentsRepository } from '@/modules/game/repositories/user-fragments.repository';
import { InviteRelationEntity } from '@/modules/share/entities/invite-relation.entity';
import { InviteRelationRepository } from '@/modules/share/repositories/invite-relation.repository';
import { WechatService } from '@/modules/share/services/wechat.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      UserLotteryChancesEntity,
      SystemConfigEntity,
      ShareRecordEntity,
      UserFragmentsEntity,
      InviteRelationEntity,
    ]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    UserRepository,
    UserContextService,
    UserLotteryChancesRepository,
    SystemConfigService,
    SystemConfigRepository,
    ShareService,
    ShareRecordRepository,
    UserFragmentsRepository,
    InviteRelationRepository,
    WechatService,
  ],
  exports: [AuthService, UserRepository],
})
export class AuthModule {}
