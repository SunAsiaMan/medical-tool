import { PartialType } from '@nestjs/mapped-types';
import { IsOptional, IsIn } from 'class-validator';
import { CreateFormulaDto } from './create-formula.dto';

export class UpdateFormulaDto extends PartialType(CreateFormulaDto) {
  @IsOptional()
  @IsIn([0, 1, 2, 3])
  status?: number;
}
