import { Controller, Post, Get, Body, Param, Query } from '@nestjs/common';
import { GameService } from './game.service';
import { CreateGameDto } from './dto/create-game.dto';
import { GuessNumberDto } from './dto/guess-number.dto';

@Controller('game')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  /**
   * 创建游戏
   * POST /api/game/create
   */
  @Post('create')
  async createGame(@Body() dto: CreateGameDto) {
    return this.gameService.createGame(dto);
  }

  /**
   * 提交猜测
   * POST /api/game/:gameId/guess
   */
  @Post(':gameId/guess')
  async guessNumber(
    @Param('gameId') gameId: string,
    @Body() dto: GuessNumberDto,
  ) {
    return this.gameService.guessNumber(gameId, dto);
  }

  /**
   * 放弃游戏
   * POST /api/game/:gameId/abandon
   */
  @Post(':gameId/abandon')
  async abandonGame(@Param('gameId') gameId: string) {
    await this.gameService.abandonGame(gameId);
    return { message: '游戏已放弃' };
  }

  /**
   * 查询游戏历史
   * GET /api/game/history/list
   */
  @Get('history/list')
  async getUserGameHistory(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.gameService.getUserGameHistory(Number(page), Number(pageSize));
  }

  /**
   * 查询游戏记录（详细版）
   * GET /api/game/records
   */
  @Get('records')
  async getGameRecords(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
    @Query('status') status?: string,
  ) {
    return this.gameService.getGameRecords(
      Number(page),
      Number(pageSize),
      status,
    );
  }

  /**
   * 查询游戏统计
   * GET /api/game/stats/summary
   */
  @Get('stats/summary')
  async getUserGameStats() {
    return this.gameService.getUserGameStats();
  }

  /**
   * 查询用户资产
   * GET /api/game/assets/summary
   */
  @Get('assets/summary')
  async getUserAssets() {
    return this.gameService.getUserAssets();
  }

  /**
   * 获取游戏配置（根据范围计算可选次数和奖励）
   * GET /api/game/config/calculate?rangeMax=100
   */
  @Get('config/calculate')
  async getGameConfig(@Query('rangeMax') rangeMax: number) {
    return this.gameService.calculateGameConfigs(Number(rangeMax));
  }

  /**
   * 查询游戏详情
   * GET /api/game/:gameId
   * ⚠️ 动态路由必须放在最后，避免拦截其他具体路由
   */
  @Get(':gameId')
  async getGameDetail(@Param('gameId') gameId: string) {
    return this.gameService.getGameDetail(gameId);
  }
}
