import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Formula } from './formula.entity';
import { FormulaVersion } from './formula-version.entity';
import { CalculationHistory } from './calculation-history.entity';
import { FormulaService } from './formula.service';
import { FormulaVersionService } from './formula-version.service';
import { CalculationHistoryService } from './calculation-history.service';
import { FormulaController } from './formula.controller';
import { CalculationHistoryController } from './calculation-history.controller';
import { FormulaEngineService } from './engine/formula-engine.service';

@Module({
  imports: [TypeOrmModule.forFeature([Formula, FormulaVersion, CalculationHistory])],
  providers: [FormulaService, FormulaVersionService, CalculationHistoryService, FormulaEngineService],
  controllers: [FormulaController, CalculationHistoryController],
  exports: [FormulaService, FormulaVersionService, CalculationHistoryService, FormulaEngineService],
})
export class FormulaModule {}
