import { Role } from 'domain/enums/role.enum';

export class RefreshResponseDto {
  role: Role;
  accessToken: string;
  refreshToken: string;
}
