const UNITS = { KB: 1024, MB: 1024 ** 2 } as const;

/** Readable size, for example `500KB` or `10MB`. */
export type FileSize = `${number}${keyof typeof UNITS}`;

export function toBytes(size: FileSize): number {
  const unit = size.slice(-2) as keyof typeof UNITS;
  return Math.floor(Number(size.slice(0, -2)) * UNITS[unit]);
}
