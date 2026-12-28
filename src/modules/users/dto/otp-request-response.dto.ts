import { MessageResponseDto } from 'core/dto/message-response.dto';

export class OtpRequestResponseDto extends MessageResponseDto {
  /** False when the message could not be delivered. The code is valid all the same. */
  isSent: boolean;
  expiresAt: Date;
  cooldownSeconds: number;
}
