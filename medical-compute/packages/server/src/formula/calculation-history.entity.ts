import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('biz_calculation_history')
export class CalculationHistory {
  @PrimaryGeneratedColumn('uuid')
  history_id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  user_id: string;

  @Column({ name: 'formula_id', type: 'uuid' })
  formula_id: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenant_id: string;

  @Column({ name: 'input_data_json', type: 'jsonb' })
  input_data_json: object;

  @Column({ name: 'output_data_json', type: 'jsonb' })
  output_data_json: object;

  @CreateDateColumn({ name: 'create_time', type: 'timestamp' })
  create_time: Date;
}
