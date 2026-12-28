import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';

import { Protected } from 'core/decorators/protected.decorator';
import { PositiveIntPipe } from 'core/pipes/positive-int.pipe';
import { Role } from 'domain/enums/role.enum';

import { AreaResponseDto } from '../dto/area-response.dto';
import { CreateAreaDto } from '../dto/create-area.dto';
import { UpdateAreaDto } from '../dto/update-area.dto';
import { AreaService } from '../services/area.service';

@Protected(Role.ADMIN)
@Controller({ path: 'admin/areas', version: '1' })
export class AdminAreaController {
  constructor(private readonly areaService: AreaService) {}

  @Post()
  async create(@Body() dto: CreateAreaDto): Promise<AreaResponseDto> {
    return AreaResponseDto.fromEntity(await this.areaService.create(dto));
  }

  @Patch(':id')
  async update(
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: UpdateAreaDto,
  ): Promise<AreaResponseDto> {
    return AreaResponseDto.fromEntity(await this.areaService.update(id, dto));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', PositiveIntPipe) id: number): Promise<void> {
    return this.areaService.delete(id);
  }
}
