import { IsString, IsEnum, IsOptional } from 'class-validator';

export class RecordShareDto {
  @IsEnum(['FRIEND', 'GROUP', 'POSTER'])
  shareType: 'FRIEND' | 'GROUP' | 'POSTER';
}

export class HandleInviteDto {
  @IsString()
  inviteCode: string;

  @IsString()
  inviteeId: string;
}

export class FirstGameCallbackDto {
  @IsString()
  userId: string;
}

export class GetMyInvitesDto {
  @IsOptional()
  @IsEnum(['ALL', 'ACTIVE', 'INACTIVE'])
  status?: 'ALL' | 'ACTIVE' | 'INACTIVE';

  @IsOptional()
  page?: number;

  @IsOptional()
  pageSize?: number;
}

export class GetLeaderboardDto {
  @IsEnum(['WEEK', 'MONTH'])
  period: 'WEEK' | 'MONTH';

  @IsOptional()
  limit?: number;
}
