import { Controller, Post, Get, Body, Query } from '@nestjs/common';
import { WithdrawService } from './withdraw.service';
import { CreateWithdrawDto } from './dto/create-withdraw.dto';

@Controller('withdraw')
export class WithdrawController {
  constructor(private readonly withdrawService: WithdrawService) {}

  /**
   * 申请提现
   * POST /api/withdraw/create
   */
  @Post('create')
  async createWithdraw(@Body() dto: CreateWithdrawDto) {
    return this.withdrawService.createWithdraw(dto);
  }

  /**
   * 查询提现记录
   * GET /api/withdraw/records
   */
  @Get('records')
  async getWithdrawRecords(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.withdrawService.getWithdrawRecords(
      Number(page),
      Number(pageSize),
    );
  }

  /**
   * 查询今日已提现金额
   * GET /api/withdraw/today-amount
   */
  @Get('today-amount')
  async getTodayWithdrawAmount() {
    const amount = await this.withdrawService.getTodayWithdrawAmount();
    return { amount };
  }
}
