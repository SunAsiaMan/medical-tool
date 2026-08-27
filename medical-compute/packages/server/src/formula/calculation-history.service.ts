import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CalculationHistory } from './calculation-history.entity';

@Injectable()
export class CalculationHistoryService {
  constructor(
    @InjectRepository(CalculationHistory)
    private readonly repo: Repository<CalculationHistory>,
  ) {}

  async create(
    userId: string,
    formulaId: string,
    tenantId: string,
    inputs: object,
    outputs: object,
  ): Promise<CalculationHistory> {
    const record = this.repo.create({
      user_id: userId,
      formula_id: formulaId,
      tenant_id: tenantId,
      input_data_json: inputs,
      output_data_json: outputs,
    });
    return this.repo.save(record);
  }

  async findByUser(
    userId: string,
    page = 1,
    pageSize = 20,
  ) {
    const p = Math.max(1, page);
    const ps = Math.min(100, Math.max(1, pageSize));
    const skip = (p - 1) * ps;

    const [data, total] = await this.repo.findAndCount({
      where: { user_id: userId },
      order: { create_time: 'DESC' },
      skip,
      take: ps,
    });

    return {
      data,
      total,
      page: p,
      pageSize: ps,
      totalPages: Math.ceil(total / ps),
    };
  }
}
