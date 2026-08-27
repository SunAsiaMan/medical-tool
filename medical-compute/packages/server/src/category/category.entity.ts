import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { SoftDeleteEntity } from '../common/entities/base.entity';

@Entity('biz_category')
export class Category extends SoftDeleteEntity {
  @PrimaryGeneratedColumn('uuid')
  category_id: string;

  @Column({ name: 'category_name', type: 'varchar', length: 100 })
  category_name: string;

  @Column({ name: 'icon', type: 'varchar', length: 64, nullable: true })
  icon: string | null;

  @Column({ name: 'sort_no', type: 'integer', default: 0 })
  sort_no: number;

  @Column({ name: 'status', type: 'smallint', default: 0 })
  status: number;
}
