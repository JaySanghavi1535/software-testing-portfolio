
const ApiError = require('../utils/ApiError');
const { nodeEnv } = require('../config/env');

const notFound = (req, res, next) =>
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details;

  if (err.name === 'ValidationError') {
    status = 400;
    details = Object.values(err.errors).map((e) => e.message);
    message = 'Validation failed';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    status = 409;
    message = `Duplicate value for: ${Object.keys(err.keyValue).join(', ')}`;
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Token expired';
  } else if (err.name === 'JsonWebTokenError') {
    status = 401;
    message = 'Invalid token';
  } else if (err.name === 'MulterError') {
    status = 400;
    message =
      {
        LIMIT_FILE_SIZE: 'File too large (sheets max 5 MB and images max 2 MB)',
        LIMIT_UNEXPECTED_FILE: 'Unexpected file or too many files. Check the field name and the limit',
      }[err.code] || err.message;
  }

  res.status(status).json({
    success: false,
    message,
    ...(details && { errors: details }),
    ...(nodeEnv === 'development' && status === 500 && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
