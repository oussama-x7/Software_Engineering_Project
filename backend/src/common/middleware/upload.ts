import multer from 'multer'

/** In-memory single-file upload. Real size/type validation happens in validateUpload (magic bytes). */
export const uploadSingle = (maxMb: number) =>
  multer({ storage: multer.memoryStorage(), limits: { fileSize: maxMb * 1024 * 1024, files: 1, fields: 10 } }).single('file')
