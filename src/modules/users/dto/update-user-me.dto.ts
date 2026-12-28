import { PartialType } from '@nestjs/mapped-types';

import { CompleteUserProfileDto } from './complete-user-profile.dto';

export class UpdateUserMeDto extends PartialType(CompleteUserProfileDto, {
  skipNullProperties: false,
}) {}
