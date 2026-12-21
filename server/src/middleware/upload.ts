import multer from 'multer';
import { RequestHandler } from 'express';
import path from 'path';
import { randomUUID as uuidv4 } from 'crypto';
import { AppError } from './error-handler';

const dataDir = process.env.DATA_DIR || path.join(__dirname, '../../../data');
const uploadsDir = path.join(dataDir, 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
    const filename = `${uuidv4()}${ext}`;
    cb(null, filename);
  }
});

const MAX_MB = parseInt(process.env.MAX_UPLOAD_MB || '1024', 10);

const parseVideoUpload = multer({
  storage,
  limits: {
    fileSize: MAX_MB * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = ['video/mp4', 'video/quicktime', 'video/x-m4v'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return cb(new AppError('INVALID_FORMAT', 'Only MP4/MOV files are allowed in v1', 400));
    }
    cb(null, true);
  }
}).single('video');

export const uploadVideo: RequestHandler = (req, res, next) => {
  parseVideoUpload(req, res, (error: unknown) => {
    if (error instanceof Error &&
        (error.message === 'Unexpected end of form' || error.message === 'Unexpected end of file')) {
      return next(new AppError('UPLOAD_INCOMPLETE', 'The upload arrived incomplete. Re-select the video and try again.', 400));
    }
    next(error);
  });
};
