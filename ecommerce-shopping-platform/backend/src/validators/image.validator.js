const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

exports.addBody = Joi.object({ variantId: objectId });

exports.removeQuery = Joi.object({
  url: Joi.string().uri().required(),
  variantId: objectId,
});