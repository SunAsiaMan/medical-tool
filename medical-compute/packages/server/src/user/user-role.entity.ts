import { Entity, PrimaryColumn } from 'typeorm';

@Entity('sys_user_role')
export class UserRole {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  user_id: string;

  @PrimaryColumn({ name: 'role_id', type: 'uuid' })
  role_id: string;
}
