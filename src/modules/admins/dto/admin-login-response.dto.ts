import { AdminResponseDto } from './admin-response.dto';

export class AdminLoginResponseDto {
  accessToken: string;
  refreshToken: string;
  user: AdminResponseDto;
}
