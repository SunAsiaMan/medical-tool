import { Column, PrimaryGeneratedColumn } from 'typeorm';

export abstract class BaseEntity {
  @Column({ name: 'tenant_id', type: 'uuid' })
  tenant_id: string;

  @Column({ name: 'create_time', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  create_time: Date;

  @Column({ name: 'create_by', type: 'uuid', nullable: true })
  create_by: string | null;

  @Column({ name: 'update_time', type: 'timestamp', nullable: true })
  update_time: Date | null;

  @Column({ name: 'update_by', type: 'uuid', nullable: true })
  update_by: string | null;

  @Column({ name: 'remark', type: 'varchar', length: 500, nullable: true })
  remark: string | null;
}

export abstract class SoftDeleteEntity extends BaseEntity {
  @Column({ name: 'del_flag', type: 'smallint', default: 0 })
  del_flag: number;
}
