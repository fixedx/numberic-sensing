import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ShareService } from './services/share.service';
import {
  RecordShareDto,
  HandleInviteDto,
  FirstGameCallbackDto,
  GetMyInvitesDto,
  GetLeaderboardDto,
} from './dto/share.dto';

@Controller('share')
export class ShareController {
  constructor(private readonly shareService: ShareService) {}

  /**
   * 获取我的分享码
   * GET /api/share/my-code
   */
  @Get('my-code')
  async getMyShareCode() {
    return this.shareService.getMyShareCode();
  }

  /**
   * 生成分享海报
   * GET /api/share/poster
   */
  @Get('poster')
  async generatePoster() {
    return this.shareService.generatePoster();
  }

  /**
   * 记录分享行为
   * POST /api/share/record
   */
  @Post('record')
  async recordShare(@Body() dto: RecordShareDto) {
    return this.shareService.recordShare(dto);
  }

  /**
   * 处理邀请注册
   * POST /api/share/handle-invite
   */
  @Post('handle-invite')
  async handleInvite(@Body() dto: HandleInviteDto) {
    return this.shareService.handleInvite(dto);
  }

  /**
   * 首次游戏回调
   * POST /api/share/first-game-callback
   */
  @Post('first-game-callback')
  async handleFirstGameReward(@Body() dto: FirstGameCallbackDto) {
    return this.shareService.handleFirstGameReward(dto);
  }

  /**
   * 查询我的邀请列表
   * GET /api/share/my-invites
   */
  @Get('my-invites')
  async getMyInvites(@Query() dto: GetMyInvitesDto) {
    return this.shareService.getMyInvites(dto);
  }

  /**
   * 获取邀请排行榜
   * GET /api/share/leaderboard
   */
  @Get('leaderboard')
  async getLeaderboard(@Query() dto: GetLeaderboardDto) {
    return this.shareService.getLeaderboard(dto);
  }
}
