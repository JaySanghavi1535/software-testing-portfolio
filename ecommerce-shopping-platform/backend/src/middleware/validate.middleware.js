const ApiError = require('../utils/ApiError');

// Usage: validate(joiSchema, 'body' | 'query' | 'params')
module.exports = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true });
  if (error) {
    const details = error.details.map((d) => d.message.replace(/"/g, ''));
    return next(new ApiError(400, 'Validation failed', details));
  }
  req[source] = value;
  next();
};