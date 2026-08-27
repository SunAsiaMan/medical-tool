import {
  Controller,
  Get,
  Post,
  Body,
  Query,
} from '@nestjs/common';
import { CalculationHistoryService } from './calculation-history.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('calculations')
export class CalculationHistoryController {
  constructor(
    private readonly service: CalculationHistoryService,
  ) {}

  @Post()
  save(
    @Body('formula_id') formulaId: string,
    @Body('input_data_json') inputData: object,
    @Body('output_data_json') outputData: object,
    @CurrentUser() user: any,
  ) {
    return this.service.create(
      user.user_id,
      formulaId,
      user.tenant_id,
      inputData ?? {},
      outputData ?? {},
    );
  }

  @Get()
  list(
    @CurrentUser() user: any,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.service.findByUser(
      user.user_id,
      page !== undefined ? Number(page) : undefined,
      pageSize !== undefined ? Number(pageSize) : undefined,
    );
  }
}
