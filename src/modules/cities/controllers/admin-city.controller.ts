import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';

import { Protected } from 'core/decorators/protected.decorator';
import { PositiveIntPipe } from 'core/pipes/positive-int.pipe';
import { Role } from 'domain/enums/role.enum';

import { CityResponseDto } from '../dto/city-response.dto';
import { CreateCityDto } from '../dto/create-city.dto';
import { UpdateCityDto } from '../dto/update-city.dto';
import { CityService } from '../services/city.service';

@Protected(Role.ADMIN)
@Controller({ path: 'admin/cities', version: '1' })
export class AdminCityController {
  constructor(private readonly cityService: CityService) {}

  @Post()
  async create(@Body() dto: CreateCityDto): Promise<CityResponseDto> {
    return CityResponseDto.fromEntity(await this.cityService.create(dto));
  }

  @Patch(':id')
  async update(
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: UpdateCityDto,
  ): Promise<CityResponseDto> {
    return CityResponseDto.fromEntity(await this.cityService.update(id, dto));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', PositiveIntPipe) id: number): Promise<void> {
    return this.cityService.delete(id);
  }
}
