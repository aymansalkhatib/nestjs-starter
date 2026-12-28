import { UserResponseDto } from './user-response.dto';

export class UserLoginResponseDto {
  accessToken: string;
  refreshToken: string;
  user: UserResponseDto;
  requiresProfileCompletion: boolean;
}
