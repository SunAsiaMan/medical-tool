import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { SoftDeleteEntity } from '../common/entities/base.entity';

@Entity('biz_formula')
export class Formula extends SoftDeleteEntity {
  @PrimaryGeneratedColumn('uuid')
  formula_id: string;

  @Column({ name: 'category_id', type: 'uuid' })
  category_id: string;

  @Column({ name: 'formula_name', type: 'varchar', length: 255 })
  formula_name: string;

  @Column({ name: 'description', type: 'varchar', length: 1000, nullable: true })
  description: string | null;

  @Column({ name: 'icon', type: 'varchar', length: 64, nullable: true })
  icon: string | null;

  @Column({ name: 'reference_text', type: 'text', nullable: true })
  reference_text: string | null;

  @Column({ name: 'status', type: 'smallint', default: 0 })
  status: number;

  @Column({ name: 'published_version_id', type: 'uuid', nullable: true })
  published_version_id: string | null;

  @Column({ name: 'formula_config_json', type: 'jsonb', nullable: true })
  formula_config_json: object | null;

  @Column({ name: 'display_config_json', type: 'jsonb', nullable: true })
  display_config_json: object | null;
}
