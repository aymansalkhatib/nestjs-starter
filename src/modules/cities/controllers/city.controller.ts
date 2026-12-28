import { Controller, Get, Param } from '@nestjs/common';

import { Public } from 'core/decorators/public.decorator';
import { PositiveIntPipe } from 'core/pipes/positive-int.pipe';

import { CityResponseDto } from '../dto/city-response.dto';
import { CityService } from '../services/city.service';

@Public()
@Controller({ path: 'cities', version: '1' })
export class CityController {
  constructor(private readonly cityService: CityService) {}

  @Get()
  async findAll(): Promise<CityResponseDto[]> {
    const cities = await this.cityService.findAll();
    return cities.map((city) => CityResponseDto.fromEntity(city));
  }

  @Get(':id')
  async findOne(@Param('id', PositiveIntPipe) id: number): Promise<CityResponseDto> {
    return CityResponseDto.fromEntity(await this.cityService.findByIdOrFail(id));
  }
}
