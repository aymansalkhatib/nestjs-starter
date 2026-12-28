import { extname } from 'node:path';
import { Injectable } from '@nestjs/common';
import { filetypeinfo } from 'magic-bytes.js';
import sharp from 'sharp';

import { AppException } from 'core/exceptions/app.exception';

import { toBytes } from './file-size.util';
import {
  FileExtension,
  FileRules,
  ImageDimensions,
  MIME_TYPES,
  UploadInput,
} from './storage.types';

/** Checks what a client uploaded against the rules of the route. */
@Injectable()
export class FileValidator {
  /** Returns the extension of an accepted file, or throws an AppException. */
  async validate(file: UploadInput, rules: FileRules): Promise<FileExtension> {
    const extension = this.assertAllowedExtension(file.originalname, rules.allowedExtensions);

    if (file.buffer.length === 0) throw AppException.unprocessable('storage.errors.file_empty');
    if (file.buffer.length > toBytes(rules.maxSize)) {
      throw AppException.unprocessable('storage.errors.file_too_large', { max: rules.maxSize });
    }

    this.assertContentMatches(file.buffer, extension);
    if (rules.dimensions) await this.assertDimensions(file.buffer, rules.dimensions);
    return extension;
  }

  private assertAllowedExtension(fileName: string, allowed: FileExtension[]): FileExtension {
    const extension = extname(fileName).slice(1).toLowerCase();
    const match = allowed.find((candidate) => candidate === extension);
    if (!match)
      throw AppException.unprocessable('storage.errors.file_type_not_allowed', {
        allowed: allowed.join(', '),
      });
    return match;
  }

  // Compares the real bytes with the extension and never looks at the declared
  // Content-Type, which the client can set to anything.
  private assertContentMatches(content: Buffer, extension: FileExtension): void {
    const isMatch =
      extension === 'txt'
        ? !content.includes(0) // text has no signature, but it never holds a NUL byte
        : filetypeinfo(content).some(({ mime }) => mime === MIME_TYPES[extension]);

    if (!isMatch) throw AppException.unprocessable('storage.errors.file_content_mismatch');
  }

  private async assertDimensions(content: Buffer, limits: ImageDimensions): Promise<void> {
    const { width, height } = await readDimensions(content);
    const { minWidth = 1, minHeight = 1, maxWidth = Infinity, maxHeight = Infinity } = limits;

    if (width < minWidth || height < minHeight) {
      throw AppException.unprocessable('storage.errors.image_too_small', { minWidth, minHeight });
    }
    if (width > maxWidth || height > maxHeight) {
      throw AppException.unprocessable('storage.errors.image_too_large', { maxWidth, maxHeight });
    }
  }
}

/** Size as displayed: a phone photo taken upright is stored sideways plus a rotation flag. */
async function readDimensions(content: Buffer): Promise<{ width: number; height: number }> {
  try {
    return (await sharp(content).metadata()).autoOrient;
  } catch (error) {
    throw AppException.unprocessable('storage.errors.image_unreadable').because(error);
  }
}
