import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Category } from './category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private categoryRepo: Repository<Category>,
  ) {}

  async findAllActive(): Promise<Category[]> {
    return this.categoryRepo.find({
      where: { status: 0, del_flag: 0 },
      order: { sort_no: 'ASC' },
    });
  }

  async findById(id: string): Promise<Category> {
    const category = await this.categoryRepo.findOne({
      where: { category_id: id, del_flag: 0 },
    });
    if (!category) {
      throw new NotFoundException('分类不存在');
    }
    return category;
  }

  async create(dto: CreateCategoryDto, userId: string): Promise<Category> {
    const category = this.categoryRepo.create({
      category_id: uuidv4(),
      tenant_id: '00000000-0000-0000-0000-000000000001',
      category_name: dto.category_name,
      icon: dto.icon ?? null,
      sort_no: dto.sort_no ?? 0,
      status: 0,
      create_by: userId,
    });
    return this.categoryRepo.save(category);
  }

  async update(id: string, dto: UpdateCategoryDto, userId: string): Promise<Category> {
    const category = await this.findById(id);

    if (dto.category_name !== undefined) {
      category.category_name = dto.category_name;
    }
    if (dto.icon !== undefined) {
      category.icon = dto.icon;
    }
    if (dto.sort_no !== undefined) {
      category.sort_no = dto.sort_no;
    }
    if (dto.status !== undefined) {
      category.status = dto.status;
    }

    category.update_by = userId;
    category.update_time = new Date();

    return this.categoryRepo.save(category);
  }

  async softDelete(id: string, userId: string): Promise<void> {
    const category = await this.findById(id);
    category.del_flag = 1;
    category.update_by = userId;
    category.update_time = new Date();
    await this.categoryRepo.save(category);
  }
}
