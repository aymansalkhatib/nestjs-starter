import { Controller, Get, Param, Query } from '@nestjs/common';

import { Public } from 'core/decorators/public.decorator';
import { mapPage } from 'core/pagination/paginate.util';
import { PaginatedResponse } from 'core/pagination/paginated-response.interface';
import { PositiveIntPipe } from 'core/pipes/positive-int.pipe';

import { AreaResponseDto } from '../dto/area-response.dto';
import { ListAreasQueryDto } from '../dto/list-areas-query.dto';
import { AreaService } from '../services/area.service';

@Public()
@Controller({ path: 'areas', version: '1' })
export class AreaController {
  constructor(private readonly areaService: AreaService) {}

  @Get()
  async findAll(@Query() query: ListAreasQueryDto): Promise<PaginatedResponse<AreaResponseDto>> {
    return mapPage(await this.areaService.findPage(query), (area) =>
      AreaResponseDto.fromEntity(area),
    );
  }

  @Get(':id')
  async findOne(@Param('id', PositiveIntPipe) id: number): Promise<AreaResponseDto> {
    return AreaResponseDto.fromEntity(await this.areaService.findByIdOrFail(id));
  }
}
