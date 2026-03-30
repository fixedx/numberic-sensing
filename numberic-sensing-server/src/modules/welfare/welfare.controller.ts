import { Controller, Post, Get, Body } from '@nestjs/common';
import { WelfareService } from './welfare.service';

@Controller('welfare')
export class WelfareController {
  constructor(private readonly welfareService: WelfareService) {}

  /**
   * 每日签到
   * POST /api/welfare/sign-in
   */
  @Post('sign-in')
  async dailySignIn() {
    return this.welfareService.dailySignIn();
  }

  /**
   * 查询签到状态
   * GET /api/welfare/sign-in/status
   */
  @Get('sign-in/status')
  async getSignInStatus() {
    return this.welfareService.getSignInStatus();
  }

  /**
   * 获取当前签到奖励（预览）
   * GET /api/welfare/sign-in/reward
   */
  @Get('sign-in/reward')
  async getSignInReward() {
    return this.welfareService.getSignInReward();
  }

  /**
   * 观看广告获得奖励
   * POST /api/welfare/watch-ad
   */
  @Post('watch-ad')
  async watchAdReward() {
    return this.welfareService.watchAdReward();
  }

  /**
   * 查询广告观看状态
   * GET /api/welfare/watch-ad/status
   */
  @Get('watch-ad/status')
  async getAdWatchStatus() {
    return this.welfareService.getAdWatchStatus();
  }

  /**
   * 碎片兑换抽奖机会
   * POST /api/welfare/exchange/chance
   */
  @Post('exchange/chance')
  async exchangeFragmentToChance(@Body('count') count: number = 1) {
    return this.welfareService.exchangeFragmentToChance(count);
  }

  /**
   * 碎片兑换现金
   * POST /api/welfare/exchange/cash
   */
  @Post('exchange/cash')
  async exchangeFragmentToCash(@Body('fragmentCount') fragmentCount: number) {
    return this.welfareService.exchangeFragmentToCash(fragmentCount);
  }
}
