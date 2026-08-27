import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Formula } from './formula.entity';
import { FormulaVersion } from './formula-version.entity';
import { CreateFormulaDto } from './dto/create-formula.dto';
import { UpdateFormulaDto } from './dto/update-formula.dto';

const DEFAULT_TENANT_ID = '00000000-0000-0000-0000-000000000001';

interface FindAllParams {
  category_id?: string;
  status?: number;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

@Injectable()
export class FormulaService {
  constructor(
    @InjectRepository(Formula)
    private formulaRepo: Repository<Formula>,
    @InjectRepository(FormulaVersion)
    private versionRepo: Repository<FormulaVersion>,
  ) {}

  private applyFilters(
    qb: SelectQueryBuilder<Formula>,
    params: FindAllParams,
    alias = 'formula',
  ): SelectQueryBuilder<Formula> {
    if (params.category_id) {
      qb.andWhere(`${alias}.category_id = :category_id`, {
        category_id: params.category_id,
      });
    }
    if (params.status !== undefined && params.status !== null) {
      qb.andWhere(`${alias}.status = :status`, { status: params.status });
    }
    if (params.keyword) {
      qb.leftJoin(
        'biz_category',
        'category',
        `category.category_id = ${alias}.category_id`,
      );
      qb.andWhere(
        `(${alias}.formula_name ILIKE :keyword OR ${alias}.description ILIKE :keyword OR category.category_name ILIKE :keyword)`,
        { keyword: `%${params.keyword}%` },
      );
    }
    return qb;
  }

  async findAll(params: FindAllParams = {}) {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 20));
    const skip = (page - 1) * pageSize;

    const qb = this.formulaRepo
      .createQueryBuilder('formula')
      .where('formula.del_flag = 0');

    this.applyFilters(qb, params);

    qb.orderBy('formula.create_time', 'DESC')
      .skip(skip)
      .take(pageSize);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findPublished(params: FindAllParams = {}) {
    const result = await this.findAll({ ...params, status: 2 });

    // Batch-load published versions for all formulas that have one
    const versionIds = [
      ...new Set(
        result.data
          .map((f) => f.published_version_id)
          .filter((id): id is string => id !== null),
      ),
    ];

    const versionsMap = new Map<string, FormulaVersion>();
    if (versionIds.length > 0) {
      const versions = await this.versionRepo
        .createQueryBuilder('version')
        .where('version.version_id IN (:...ids)', { ids: versionIds })
        .getMany();
      versions.forEach((v) => versionsMap.set(v.version_id, v));
    }

    const data = result.data.map((formula) => ({
      ...formula,
      publishedVersion: formula.published_version_id
        ? versionsMap.get(formula.published_version_id) || null
        : null,
    }));

    return { ...result, data };
  }

  async findOne(id: string): Promise<Formula> {
    const formula = await this.formulaRepo.findOne({
      where: { formula_id: id, del_flag: 0 },
    });
    if (!formula) {
      throw new NotFoundException('公式不存在');
    }
    return formula;
  }

  async findPublishedById(id: string): Promise<{
    formula: Formula;
    config: FormulaVersion | null;
  }> {
    const formula = await this.formulaRepo.findOne({
      where: { formula_id: id, status: 2, del_flag: 0 },
    });
    if (!formula) {
      throw new NotFoundException('公式不存在或未发布');
    }

    let config: FormulaVersion | null = null;
    if (formula.published_version_id) {
      config = await this.versionRepo.findOne({
        where: { version_id: formula.published_version_id },
      });
    }

    return { formula, config };
  }

  async create(dto: CreateFormulaDto, userId: string): Promise<Formula> {
    const formulaId = uuidv4();

    const formula = this.formulaRepo.create({
      formula_id: formulaId,
      tenant_id: DEFAULT_TENANT_ID,
      category_id: dto.category_id,
      formula_name: dto.formula_name,
      description: dto.description ?? null,
      icon: dto.icon ?? null,
      reference_text: dto.reference_text ?? null,
      status: 0,
      formula_config_json: (dto.formula_config_json as any) ?? null,
      display_config_json: (dto.display_config_json as any) ?? null,
      create_by: userId,
    });

    const version = this.versionRepo.create({
      version_id: uuidv4(),
      formula_id: formulaId,
      tenant_id: DEFAULT_TENANT_ID,
      version_no: 1,
      formula_config_json: (dto.formula_config_json as any) ?? {},
      display_config_json: (dto.display_config_json as any) ?? null,
      change_description: '初始版本',
      create_by: userId,
    });

    await this.formulaRepo.save(formula);
    await this.versionRepo.save(version);
    return formula;
  }

  async update(id: string, dto: UpdateFormulaDto): Promise<Formula> {
    const formula = await this.findOne(id);

    if (dto.category_id !== undefined) {
      formula.category_id = dto.category_id;
    }
    if (dto.formula_name !== undefined) {
      formula.formula_name = dto.formula_name;
    }
    if (dto.description !== undefined) {
      formula.description = dto.description;
    }
    if (dto.icon !== undefined) {
      formula.icon = dto.icon;
    }
    if (dto.reference_text !== undefined) {
      formula.reference_text = dto.reference_text;
    }
    if (dto.status !== undefined) {
      formula.status = dto.status;
    }
    if (dto.formula_config_json !== undefined) {
      formula.formula_config_json = dto.formula_config_json as any;
    }
    if (dto.display_config_json !== undefined) {
      formula.display_config_json = dto.display_config_json as any;
    }

    formula.update_time = new Date();

    return this.formulaRepo.save(formula);
  }

  async softDelete(id: string, userId: string): Promise<void> {
    const formula = await this.findOne(id);
    formula.del_flag = 1;
    formula.update_by = userId;
    formula.update_time = new Date();
    await this.formulaRepo.save(formula);
  }
}
