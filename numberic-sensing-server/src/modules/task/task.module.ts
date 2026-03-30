import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskController } from './task.controller';
import { TaskService } from './task.service';
import { TaskEntity } from './entities/task.entity';
import { UserTaskProgressEntity } from './entities/user-task-progress.entity';
import { TaskRepository } from './repositories/task.repository';
import { UserTaskProgressRepository } from './repositories/user-task-progress.repository';
import { GameModule } from '@/modules/game/game.module';
import { UserContextService } from '@/common/services/user-context.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TaskEntity, UserTaskProgressEntity]),
    GameModule,
  ],
  controllers: [TaskController],
  providers: [
    TaskService,
    TaskRepository,
    UserTaskProgressRepository,
    UserContextService,
  ],
  exports: [TaskService],
})
export class TaskModule {}
