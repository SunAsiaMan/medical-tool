import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('audit_operation_log', { schema: 'audit' })
export class AuditOperationLog {
  @PrimaryGeneratedColumn('uuid')
  log_id: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenant_id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  user_id: string | null;

  @Column({ name: 'username', type: 'varchar', length: 64, nullable: true })
  username: string | null;

  @Column({ name: 'operation_type', type: 'varchar', length: 64 })
  operation_type: string;

  @Column({ name: 'target_type', type: 'varchar', length: 64, nullable: true })
  target_type: string | null;

  @Column({ name: 'target_id', type: 'uuid', nullable: true })
  target_id: string | null;

  @Column({ name: 'target_name', type: 'varchar', length: 255, nullable: true })
  target_name: string | null;

  @Column({ name: 'request_method', type: 'varchar', length: 10, nullable: true })
  request_method: string | null;

  @Column({ name: 'request_url', type: 'varchar', length: 500, nullable: true })
  request_url: string | null;

  @Column({ name: 'request_params', type: 'text', nullable: true })
  request_params: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true })
  ip_address: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 500, nullable: true })
  user_agent: string | null;

  @Column({ name: 'execution_time_ms', type: 'integer', nullable: true })
  execution_time_ms: number | null;

  @Column({ name: 'result_status', type: 'smallint', default: 0 })
  result_status: number;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  error_message: string | null;

  @CreateDateColumn({ name: 'create_time', type: 'timestamp' })
  create_time: Date;
}
