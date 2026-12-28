import { SetMetadata } from '@nestjs/common';

export enum ThrottlerName {
  DEFAULT = 'default',
  AUTH = 'auth',
  UPLOAD = 'upload',
}

export const THROTTLER_METADATA = 'app:throttler';

/** Applies the AUTH_THROTTLE_* budget. Use it on login, OTP and refresh routes. */
export const AuthThrottle = () => SetMetadata(THROTTLER_METADATA, ThrottlerName.AUTH);

/** Applies the UPLOAD_THROTTLE_* budget. Use it on file-upload routes. */
export const UploadThrottle = () => SetMetadata(THROTTLER_METADATA, ThrottlerName.UPLOAD);
