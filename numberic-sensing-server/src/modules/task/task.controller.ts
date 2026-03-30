import { Controller, Get, Post, Param, Query } from '@nestjs/common';
import { TaskService } from './task.service';

@Controller('task')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  /**
   * 查询任务列表
   * GET /api/task/list?taskType=DAILY
   */
  @Get('list')
  async getTaskList(@Query('taskType') taskType: string = 'DAILY') {
    return this.taskService.getTaskList(taskType);
  }

  /**
   * 领取任务奖励
   * POST /api/task/:taskId/claim
   */
  @Post(':taskId/claim')
  async claimReward(@Param('taskId') taskId: string) {
    return this.taskService.claimReward(taskId);
  }
}
