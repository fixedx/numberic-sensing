import { IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateWithdrawDto {
  @Type(() => Number)
  @IsNumber()
  amount: number; // 金额验证移到service层，使用系统配置

  @IsString()
  withdrawType: string; // 'WECHAT' | 'ALIPAY'
}
