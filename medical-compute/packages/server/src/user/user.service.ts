import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UserService {
  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  async createUser(dto: CreateUserDto): Promise<User> {
    const existing = await this.userRepo.findOne({ where: { username: dto.username } });
    if (existing) throw new ConflictException('用户名已存在');
    const user = this.userRepo.create({
      user_id: uuidv4(),
      tenant_id: '00000000-0000-0000-0000-000000000001', // default tenant
      username: dto.username,
      password_hash: await bcrypt.hash(dto.password, 10),
      real_name: dto.real_name || null,
      mobile: dto.mobile || null,
      email: dto.email || null,
      user_type: dto.user_type,
    });
    return this.userRepo.save(user);
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { username, del_flag: 0 } });
  }

  async findById(user_id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { user_id, del_flag: 0 } });
  }

  async findAll(page = 1, pageSize = 20): Promise<{ items: User[]; total: number }> {
    const [items, total] = await this.userRepo.findAndCount({
      where: { del_flag: 0 },
      skip: (page - 1) * pageSize,
      take: pageSize,
      order: { create_time: 'DESC' },
    });
    return { items, total };
  }
}
