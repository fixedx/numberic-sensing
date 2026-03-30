import {
  Module,
  NestModule,
  MiddlewareConsumer,
  RequestMethod,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameController } from './game.controller';
import { GameService } from './game.service';
import { WithdrawController } from './withdraw.controller';
import { WithdrawCallbackController } from './withdraw-callback.controller';
import { WithdrawService } from './withdraw.service';
import { GameEntity } from './entities/game.entity';
import { GameRecordEntity } from './entities/game-record.entity';
import { UserBalanceEntity } from './entities/user-balance.entity';
import { UserFragmentsEntity } from './entities/user-fragments.entity';
import { UserLotteryChancesEntity } from './entities/user-lottery-chances.entity';
import { WithdrawRecordEntity } from './entities/withdraw-record.entity';
import { GameRepository } from './repositories/game.repository';
import { GameRecordRepository } from './repositories/game-record.repository';
import { UserBalanceRepository } from './repositories/user-balance.repository';
import { UserFragmentsRepository } from './repositories/user-fragments.repository';
import { UserLotteryChancesRepository } from './repositories/user-lottery-chances.repository';
import { WithdrawRecordRepository } from './repositories/withdraw-record.repository';
import { UserContextService } from '@/common/services/user-context.service';
import { WechatPayService } from './services/wechat-pay.service';
import { UserEntity } from '@/modules/auth/entities/user.entity';
import { UserRepository } from '@/modules/auth/repositories/user.repository';
import { SystemConfigModule } from '@/modules/system-config/system-config.module';
import { RawBodyMiddleware } from '@/common/middleware/raw-body.middleware';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      GameEntity,
      GameRecordEntity,
      UserBalanceEntity,
      UserFragmentsEntity,
      UserLotteryChancesEntity,
      WithdrawRecordEntity,
      UserEntity,
    ]),
    SystemConfigModule,
  ],
  controllers: [GameController, WithdrawController, WithdrawCallbackController],
  providers: [
    GameService,
    WithdrawService,
    GameRepository,
    GameRecordRepository,
    UserBalanceRepository,
    UserFragmentsRepository,
    UserLotteryChancesRepository,
    WithdrawRecordRepository,
    UserContextService,
    WechatPayService,
    UserRepository,
  ],
  exports: [
    GameService,
    WithdrawService,
    GameRepository,
    UserBalanceRepository,
    UserFragmentsRepository,
    UserLotteryChancesRepository,
  ],
})
export class GameModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // 为微信回调路由应用 raw body 中间件
    consumer.apply(RawBodyMiddleware).forRoutes({
      path: 'withdraw/callback/wechat',
      method: RequestMethod.POST,
    });
  }
}
