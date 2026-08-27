import { Controller, Get, Query } from '@nestjs/common';
import { AuditService } from './audit.service';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('audit')
@Roles('super_admin', 'auditor')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('operations')
  findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('operation_type') operation_type?: string,
    @Query('target_type') target_type?: string,
    @Query('user_id') user_id?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.auditService.findAll({
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
      operation_type,
      target_type,
      user_id,
      startDate,
      endDate,
    });
  }
}
