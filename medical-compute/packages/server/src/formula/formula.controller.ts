import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { FormulaService } from './formula.service';
import { FormulaVersionService } from './formula-version.service';
import { CreateFormulaDto } from './dto/create-formula.dto';
import { UpdateFormulaDto } from './dto/update-formula.dto';
import { SaveVersionDto } from './dto/save-version.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('formulas')
export class FormulaController {
  constructor(
    private readonly formulaService: FormulaService,
    private readonly formulaVersionService: FormulaVersionService,
  ) {}

  @Get()
  findAll(
    @Query('category_id') category_id?: string,
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.formulaService.findAll({
      category_id,
      status: status !== undefined ? Number(status) : undefined,
      keyword,
      page: page !== undefined ? Number(page) : undefined,
      pageSize: pageSize !== undefined ? Number(pageSize) : undefined,
    });
  }

  @Public()
  @Get('published')
  findPublished(
    @Query('category_id') category_id?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.formulaService.findPublished({
      category_id,
      keyword,
      page: page !== undefined ? Number(page) : undefined,
      pageSize: pageSize !== undefined ? Number(pageSize) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.formulaService.findOne(id);
  }

  @Public()
  @Get(':id/published')
  findPublishedById(@Param('id') id: string) {
    return this.formulaService.findPublishedById(id);
  }

  @Post()
  @Roles('super_admin', 'content_admin', 'content_editor')
  create(@Body() dto: CreateFormulaDto, @CurrentUser() user: any) {
    return this.formulaService.create(dto, user.user_id);
  }

  @Put(':id')
  @Roles('super_admin', 'content_admin', 'content_editor')
  update(@Param('id') id: string, @Body() dto: UpdateFormulaDto) {
    return this.formulaService.update(id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'content_admin', 'content_editor')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.formulaService.softDelete(id, user.user_id);
  }

  // ── Version management endpoints ──

  @Post(':id/versions')
  @Roles('super_admin', 'content_admin', 'content_editor')
  saveDraft(
    @Param('id') id: string,
    @Body() dto: SaveVersionDto,
    @CurrentUser() user: any,
  ) {
    return this.formulaVersionService.saveDraft(
      id,
      dto.formula_config_json as any,
      dto.display_config_json,
      dto.change_description,
      user.user_id,
    );
  }

  @Post(':id/submit-review')
  @Roles('super_admin', 'content_admin', 'content_editor')
  submitReview(@Param('id') id: string) {
    return this.formulaVersionService.submitReview(id);
  }

  @Post(':id/publish')
  @Roles('super_admin', 'content_admin')
  publish(@Param('id') id: string) {
    return this.formulaVersionService.publish(id);
  }

  @Post(':id/offline')
  @Roles('super_admin', 'content_admin')
  offline(@Param('id') id: string) {
    return this.formulaVersionService.offline(id);
  }

  @Get(':id/versions')
  @Roles('super_admin', 'content_admin', 'content_editor')
  getVersions(@Param('id') id: string) {
    return this.formulaVersionService.getVersions(id);
  }
}
