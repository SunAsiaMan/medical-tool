import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { FormulaVersion } from './formula-version.entity';
import { Formula } from './formula.entity';
import type { IFormulaConfig } from '@medical-compute/shared';

@Injectable()
export class FormulaVersionService {
  constructor(
    @InjectRepository(FormulaVersion)
    private versionRepo: Repository<FormulaVersion>,
    @InjectRepository(Formula)
    private formulaRepo: Repository<Formula>,
  ) {}

  async saveDraft(
    formulaId: string,
    config: IFormulaConfig,
    displayConfig: any,
    changeDescription: string,
    userId: string,
  ): Promise<FormulaVersion> {
    const formula = await this.formulaRepo.findOne({
      where: { formula_id: formulaId, del_flag: 0 },
    });
    if (!formula) {
      throw new NotFoundException('公式不存在');
    }

    const lastVersion = await this.versionRepo.findOne({
      where: { formula_id: formulaId },
      order: { version_no: 'DESC' },
    });

    const version = this.versionRepo.create({
      version_id: uuidv4(),
      formula_id: formulaId,
      tenant_id: formula.tenant_id,
      version_no: (lastVersion?.version_no || 0) + 1,
      formula_config_json: config as any,
      display_config_json: displayConfig ?? null,
      change_description: changeDescription,
      create_by: userId,
    });

    return this.versionRepo.save(version);
  }

  async submitReview(formulaId: string): Promise<void> {
    const formula = await this.findFormulaOrThrow(formulaId);
    formula.status = 1; // 1 = pending_review
    formula.update_time = new Date();
    await this.formulaRepo.save(formula);
  }

  async publish(formulaId: string): Promise<void> {
    const formula = await this.findFormulaOrThrow(formulaId);

    const lastVersion = await this.versionRepo.findOne({
      where: { formula_id: formulaId },
      order: { version_no: 'DESC' },
    });

    formula.status = 2; // 2 = published
    formula.published_version_id = lastVersion?.version_id ?? null;
    formula.update_time = new Date();
    await this.formulaRepo.save(formula);
  }

  async offline(formulaId: string): Promise<void> {
    const formula = await this.findFormulaOrThrow(formulaId);
    formula.status = 3; // 3 = offline
    formula.update_time = new Date();
    await this.formulaRepo.save(formula);
  }

  async getVersions(formulaId: string): Promise<FormulaVersion[]> {
    // Verify formula exists
    await this.findFormulaOrThrow(formulaId);

    return this.versionRepo.find({
      where: { formula_id: formulaId },
      order: { version_no: 'DESC' },
    });
  }

  private async findFormulaOrThrow(formulaId: string): Promise<Formula> {
    const formula = await this.formulaRepo.findOne({
      where: { formula_id: formulaId, del_flag: 0 },
    });
    if (!formula) {
      throw new NotFoundException('公式不存在');
    }
    return formula;
  }
}
