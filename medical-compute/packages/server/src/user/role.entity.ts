import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { SoftDeleteEntity } from '../common/entities/base.entity';

@Entity('sys_role')
export class Role extends SoftDeleteEntity {
  @PrimaryGeneratedColumn('uuid')
  role_id: string;

  @Column({ name: 'role_name', type: 'varchar', length: 100 })
  role_name: string;

  @Column({ name: 'role_code', type: 'varchar', length: 64 })
  role_code: string;

  @Column({ name: 'status', type: 'smallint', default: 0 })
  status: number;
}
