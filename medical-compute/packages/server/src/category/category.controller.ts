import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
} from '@nestjs/common';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get()
  @Public()
  findAll() {
    return this.categoryService.findAllActive();
  }

  @Get(':id')
  @Public()
  findOne(@Param('id') id: string) {
    return this.categoryService.findById(id);
  }

  @Post()
  @Roles('super_admin', 'content_admin', 'content_editor')
  create(@Body() dto: CreateCategoryDto, @CurrentUser() user: any) {
    return this.categoryService.create(dto, user.user_id);
  }

  @Put(':id')
  @Roles('super_admin', 'content_admin', 'content_editor')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser() user: any,
  ) {
    return this.categoryService.update(id, dto, user.user_id);
  }

  @Delete(':id')
  @Roles('super_admin', 'content_admin', 'content_editor')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.categoryService.softDelete(id, user.user_id);
  }
}
