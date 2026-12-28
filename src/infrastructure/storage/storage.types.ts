import { FileSize } from './file-size.util';

/** MIME type of each extension the storage understands. Add a line to support another one. */
export const MIME_TYPES = {
  avif: 'image/avif',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  ogg: 'audio/ogg',
  pdf: 'application/pdf',
  png: 'image/png',
  txt: 'text/plain',
  webp: 'image/webp',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
} as const;

export type FileExtension = keyof typeof MIME_TYPES;

export enum Visibility {
  /** Served from a permanent URL that anyone can open. */
  PUBLIC = 'public',
  /** Served only from a temporary signed URL. */
  PRIVATE = 'private',
}

/** The part of a Multer file the storage reads. The MIME type is left out: the client writes it. */
export type UploadInput = Pick<Express.Multer.File, 'buffer' | 'originalname'>;

export interface ImageDimensions {
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
}

export interface FileRules {
  allowedExtensions: FileExtension[];
  maxSize: FileSize;
  dimensions?: ImageDimensions;
}

export interface UploadOptions extends Partial<FileRules> {
  visibility: Visibility;
  folder: string;
  /**
   * Images are turned upright, shrunk and saved as JPEG on a white background.
   * Pass false to keep the original, for example a logo with transparency.
   */
  optimizeImage?: boolean;
}

export interface StoredFile {
  /** Save this in the database. Turn it into a URL with `getAccessUrl`. */
  key: string;
  mimeType: string;
  size: number;
}

export interface AccessUrl {
  url: string;
  /** Set for private files only. */
  expiresAt?: Date;
}
