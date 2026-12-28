import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';

import { Protected } from 'core/decorators/protected.decorator';
import { mapPage } from 'core/pagination/paginate.util';
import { PaginatedResponse } from 'core/pagination/paginated-response.interface';
import { PositiveIntPipe } from 'core/pipes/positive-int.pipe';
import { Role } from 'domain/enums/role.enum';

import { CreateUserDto } from '../dto/create-user.dto';
import { ListUsersQueryDto } from '../dto/list-users-query.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { UserService } from '../services/user.service';

@Protected(Role.ADMIN)
@Controller({ path: 'admin/users', version: '1' })
export class AdminUserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  async findAll(@Query() query: ListUsersQueryDto): Promise<PaginatedResponse<UserResponseDto>> {
    return mapPage(await this.userService.findPage(query), (user) =>
      this.userService.buildResponseDto(user),
    );
  }

  @Post()
  async create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    return this.userService.buildResponseDto(await this.userService.create(dto));
  }

  @Get(':id')
  async findOne(@Param('id', PositiveIntPipe) id: number): Promise<UserResponseDto> {
    return this.userService.buildResponseDto(await this.userService.findByIdOrFail(id));
  }

  @Patch(':id/activate')
  async activate(@Param('id', PositiveIntPipe) id: number): Promise<UserResponseDto> {
    return this.userService.buildResponseDto(await this.userService.activate(id));
  }

  @Patch(':id/deactivate')
  async deactivate(@Param('id', PositiveIntPipe) id: number): Promise<UserResponseDto> {
    return this.userService.buildResponseDto(await this.userService.deactivate(id));
  }
}
