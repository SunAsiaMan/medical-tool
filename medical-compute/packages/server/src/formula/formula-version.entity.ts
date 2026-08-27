import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('biz_formula_version')
export class FormulaVersion {
  @PrimaryGeneratedColumn('uuid')
  version_id: string;

  @Column({ name: 'formula_id', type: 'uuid' })
  formula_id: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenant_id: string;

  @Column({ name: 'version_no', type: 'integer' })
  version_no: number;

  @Column({ name: 'formula_config_json', type: 'jsonb' })
  formula_config_json: object;

  @Column({ name: 'display_config_json', type: 'jsonb', nullable: true })
  display_config_json: object | null;

  @Column({ name: 'change_description', type: 'varchar', length: 1000, nullable: true })
  change_description: string | null;

  @CreateDateColumn({ name: 'create_time', type: 'timestamp' })
  create_time: Date;

  @Column({ name: 'create_by', type: 'uuid', nullable: true })
  create_by: string | null;

  @Column({ name: 'remark', type: 'varchar', length: 500, nullable: true })
  remark: string | null;
}
