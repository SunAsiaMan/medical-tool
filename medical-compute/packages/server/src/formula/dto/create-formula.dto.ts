import { IsString, IsUUID, IsOptional, IsObject } from 'class-validator';

export class CreateFormulaDto {
  @IsUUID()
  category_id: string;

  @IsString()
  formula_name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsString()
  reference_text?: string;

  @IsOptional()
  @IsObject()
  formula_config_json?: Record<string, any>;

  @IsOptional()
  @IsObject()
  display_config_json?: Record<string, any>;
}
