import { randomBytes } from 'node:crypto';

const DEFAULT_TOKEN_BYTES = 48;

/** Random opaque token (refresh tokens, reset links). 48 bytes encode to 64 base64url characters. */
export function generateOpaqueToken(byteLength = DEFAULT_TOKEN_BYTES): string {
  return randomBytes(byteLength).toString('base64url');
}
