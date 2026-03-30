import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserContextService } from '@/common/services/user-context.service';
import { Transactional } from '@/common/decorators/transaction.decorator';
import { TaskRepository } from './repositories/task.repository';
import { UserTaskProgressRepository } from './repositories/user-task-progress.repository';
import { UserBalanceRepository } from '@/modules/game/repositories/user-balance.repository';
import { UserFragmentsRepository } from '@/modules/game/repositories/user-fragments.repository';
import { UserLotteryChancesRepository } from '@/modules/game/repositories/user-lottery-chances.repository';

@Injectable()
export class TaskService {
  constructor(
    private dataSource: DataSource,
    private userContextService: UserContextService,
    private taskRepository: TaskRepository,
    private userTaskProgressRepository: UserTaskProgressRepository,
    private userBalanceRepository: UserBalanceRepository,
    private userFragmentsRepository: UserFragmentsRepository,
    private userLotteryChancesRepository: UserLotteryChancesRepository,
  ) {}

  /**
   * 查询任务列表（带进度）
   */
  async getTaskList(taskType: string) {
    const userId = this.userContextService.getCurrentUserId();

    // 查询任务列表
    const tasks = await this.taskRepository.findByType(taskType);

    // 查询用户所有任务进度
    const progressList =
      await this.userTaskProgressRepository.findUserAllProgress(userId);
    const progressMap = new Map(progressList.map((p) => [p.task_id, p]));

    // 合并数据
    return tasks.map((task) => {
      const progress = progressMap.get(task.id) || {
        current_progress: 0,
        is_completed: false,
        is_rewarded: false,
      };

      return {
        taskId: task.id,
        taskName: task.task_name,
        taskDesc: task.task_desc,
        taskType: task.task_type,
        triggerType: task.trigger_type,
        targetProgress: task.target_progress,
        currentProgress: progress.current_progress,
        isCompleted: progress.is_completed,
        isRewarded: progress.is_rewarded,
        icon: task.icon,
        rewards: {
          cashReward: Number(task.cash_reward),
          fragmentReward: task.fragment_reward,
          lotteryChanceReward: task.lottery_chance_reward,
          experienceReward: task.experience_reward,
        },
      };
    });
  }

  /**
   * 更新任务进度
   */
  @Transactional()
  async updateTaskProgress(
    userId: string,
    triggerType: string,
    increment: number = 1,
  ) {
    // 查询相关任务
    const tasks = await this.taskRepository.findByTriggerType(triggerType);

    for (const task of tasks) {
      const progress = await this.userTaskProgressRepository.findOrCreate(
        userId,
        task.id,
      );

      // 如果已完成，跳过
      if (progress.is_completed) {
        continue;
      }

      // 增加进度
      progress.current_progress += increment;

      // 检查是否完成
      if (progress.current_progress >= task.target_progress) {
        progress.is_completed = true;
        progress.completed_at = new Date();
      }

      await this.userTaskProgressRepository.save(progress);
    }
  }

  /**
   * 领取任务奖励
   */
  @Transactional()
  async claimReward(taskId: string) {
    const userId = this.userContextService.getCurrentUserId();

    // 查询任务
    const task = await this.taskRepository.findOneById(taskId);
    if (!task) {
      throw new NotFoundException('任务不存在');
    }

    // 查询进度
    const progress = await this.userTaskProgressRepository.findUserTaskProgress(
      userId,
      taskId,
    );
    if (!progress) {
      throw new BadRequestException('任务未开始');
    }

    if (!progress.is_completed) {
      throw new BadRequestException('任务未完成');
    }

    if (progress.is_rewarded) {
      throw new BadRequestException('奖励已领取');
    }

    // 发放奖励
    if (task.cash_reward > 0) {
      await this.userBalanceRepository.increaseBalance(
        userId,
        Number(task.cash_reward),
      );
    }

    if (task.fragment_reward > 0) {
      await this.userFragmentsRepository.increaseFragments(
        userId,
        task.fragment_reward,
      );
    }

    if (task.lottery_chance_reward > 0) {
      await this.userLotteryChancesRepository.increaseChances(
        userId,
        task.lottery_chance_reward,
      );
    }

    // 标记为已领取
    progress.is_rewarded = true;
    progress.rewarded_at = new Date();
    await this.userTaskProgressRepository.save(progress);

    return {
      message: '奖励领取成功',
      rewards: {
        cashReward: Number(task.cash_reward),
        fragmentReward: task.fragment_reward,
        lotteryChanceReward: task.lottery_chance_reward,
        experienceReward: task.experience_reward,
      },
    };
  }
}
