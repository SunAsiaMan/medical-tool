import { IsString, IsObject, IsOptional } from 'class-validator';

export class SaveVersionDto {
  @IsObject()
  formula_config_json: Record<string, any>;

  @IsOptional()
  @IsObject()
  display_config_json?: Record<string, any>;

  @IsString()
  change_description: string;
}
