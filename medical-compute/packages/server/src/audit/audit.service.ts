import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditOperationLog } from './audit-operation-log.entity';

export interface AuditQuery {
  page: number;
  pageSize: number;
  operation_type?: string;
  target_type?: string;
  user_id?: string;
  startDate?: string;
  endDate?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditOperationLog)
    private logRepo: Repository<AuditOperationLog>,
  ) {}

  async log(data: Partial<AuditOperationLog>): Promise<AuditOperationLog> {
    const entity = this.logRepo.create(data);
    return this.logRepo.save(entity);
  }

  async findAll(query: AuditQuery): Promise<{ items: AuditOperationLog[]; total: number }> {
    const qb = this.logRepo
      .createQueryBuilder('log')
      .orderBy('log.create_time', 'DESC');

    if (query.operation_type) {
      qb.andWhere('log.operation_type = :op', { op: query.operation_type });
    }
    if (query.target_type) {
      qb.andWhere('log.target_type = :tt', { tt: query.target_type });
    }
    if (query.user_id) {
      qb.andWhere('log.user_id = :uid', { uid: query.user_id });
    }
    if (query.startDate) {
      qb.andWhere('log.create_time >= :startDate', { startDate: query.startDate });
    }
    if (query.endDate) {
      qb.andWhere('log.create_time <= :endDate', { endDate: query.endDate });
    }

    const [items, total] = await qb
      .skip((query.page - 1) * query.pageSize)
      .take(query.pageSize)
      .getManyAndCount();

    return { items, total };
  }
}
