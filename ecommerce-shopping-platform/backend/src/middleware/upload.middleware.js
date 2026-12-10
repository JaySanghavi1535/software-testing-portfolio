const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');

const IMAGE_DIR = path.join(__dirname, '../../uploads/products');
fs.mkdirSync(IMAGE_DIR, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const sheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    /\.(xlsx|xls|csv)$/i.test(file.originalname)
      ? cb(null, true)
      : cb(new ApiError(400, 'Only .xlsx, .xls or .csv files are allowed')),
});

const images = multer({
  storage: multer.diskStorage({
    destination: IMAGE_DIR,
    filename: (req, file, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype]
      ? cb(null, true)
      : cb(new ApiError(400, 'Only JPG, PNG or WebP images are allowed')),
});

exports.uploadSheet = sheet.single('file');
exports.uploadImages = images.array('images', 5);
exports.IMAGE_DIR = IMAGE_DIR;