import { IsString, IsNotEmpty, IsOptional, IsObject } from 'class-validator';

export class CreateSystemConfigDto {
  @IsString()
  @IsNotEmpty()
  configKey: string;

  @IsString()
  @IsNotEmpty()
  configName: string;

  @IsObject()
  @IsNotEmpty()
  configValue: Record<string, any>;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  category?: string;
}

export class UpdateSystemConfigDto {
  @IsString()
  @IsOptional()
  configName?: string;

  @IsObject()
  @IsOptional()
  configValue?: Record<string, any>;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  category?: string;
}
