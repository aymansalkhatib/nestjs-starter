# Storage

Files on the local disk or in Supabase Storage, behind one service.

```ts
@Post('photo')
@UploadThrottle()
@UseInterceptors(FileInterceptor('photo'))
updatePhoto(@CurrentUser('id') id: number, @UploadedFile() photo?: Express.Multer.File) {}
```

```ts
const { key } = await this.storageService.upload(photo, {
  visibility: Visibility.PUBLIC,
  folder: 'avatars/users',
});
```

Save the `key` in the database and turn it into a link when you answer:

```ts
const { url, expiresAt } = await this.storageService.getAccessUrl(key);
```

A `PUBLIC` file has a permanent link. A `PRIVATE` one gets a signed link that expires, after an hour by default. For a
list, `getAccessUrls(keys)` signs them all in one call.

## What an upload goes through

1. The extension must be allowed, the size within the limit, and the **content** must match the extension. The name and
   the type the client sent are not trusted.
2. Images are turned upright, shrunk to 1600 pixels and about 150KB, and saved as JPEG on white, without the location
   phones embed.
3. The file gets a random name.

| Option | Default |
| --- | --- |
| `allowedExtensions` | `png, jpg, jpeg, webp` |
| `maxSize` | `10MB`. Reading stops at 25MB whatever the option says |
| `dimensions` | none: `{ minWidth, minHeight, maxWidth, maxHeight }` |
| `optimizeImage` | `true`. Pass `false` to keep the original, for example a transparent logo |

To accept another type, add its extension to `MIME_TYPES`.

A request may hold one file and 20 short text fields, because all of it is kept in memory. For several files, give the
interceptor its own limits: `FilesInterceptor('photos', 5, { limits: { files: 5, fileSize: toBytes('10MB') } })`.

## Replacing and deleting

Save the new key first, then call `discard(previousKey)`: it logs a failure instead of failing a request that is already
done. Use `delete(key)` when the deletion is the request.

## Another backend

Extend `StorageProvider` (S3, R2, Azure) and return it from `storage.module.ts`. Validation, images and links stay the
same.

## Local files

`LocalStorageController` serves them at `/storage/public/...` and `/storage/private/...`. Private links carry an expiry
and an HMAC signature made with `STORAGE_LOCAL_SIGNING_SECRET`.
