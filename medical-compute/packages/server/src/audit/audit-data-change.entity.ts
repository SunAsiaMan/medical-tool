import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('audit_data_change', { schema: 'audit' })
export class AuditDataChange {
  @PrimaryGeneratedColumn('uuid')
  change_id: string;

  @Column({ name: 'log_id', type: 'uuid', nullable: true })
  log_id: string | null;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenant_id: string;

  @Column({ name: 'target_type', type: 'varchar', length: 64 })
  target_type: string;

  @Column({ name: 'target_id', type: 'uuid' })
  target_id: string;

  @Column({ name: 'field_name', type: 'varchar', length: 100, nullable: true })
  field_name: string | null;

  @Column({ name: 'old_value', type: 'text', nullable: true })
  old_value: string | null;

  @Column({ name: 'new_value', type: 'text', nullable: true })
  new_value: string | null;

  @CreateDateColumn({ name: 'create_time', type: 'timestamp' })
  create_time: Date;
}
