import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { SoftDeleteEntity } from '../common/entities/base.entity';

@Entity('sys_user')
export class User extends SoftDeleteEntity {
  @PrimaryGeneratedColumn('uuid')
  user_id: string;

  @Column({ name: 'username', type: 'varchar', length: 64 })
  username: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  password_hash: string;

  @Column({ name: 'real_name', type: 'varchar', length: 100, nullable: true })
  real_name: string | null;

  @Column({ name: 'mobile', type: 'varchar', length: 20, nullable: true })
  mobile: string | null;

  @Column({ name: 'email', type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Column({ name: 'user_type', type: 'smallint', default: 0 })
  user_type: number;

  @Column({ name: 'status', type: 'smallint', default: 0 })
  status: number;

  @Column({ name: 'last_login_time', type: 'timestamp', nullable: true })
  last_login_time: Date | null;
}
